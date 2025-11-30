const express = require('express');
const axios = require('axios');
const router = express.Router();

/**
 * POST /api/plan
 * 
 * Calculates optimal fuel refueling plan for a route.
 * Uses greedy algorithm to minimize total fuel cost.
 * 
 * @body {Object} geometry - GeoJSON LineString representing the route
 * @body {Array} [stations] - Optional array of stations (if not provided, will call /api/stations)
 * @body {string} fuelType - Fuel type: '95', '98', or 'diesel'
 * @body {number} consumption - Fuel consumption in L/100km
 * @body {number} tankCapacity - Tank capacity in liters
 * @body {number} currentFuel - Current fuel level in liters
 * @body {number} [radiusMeters=3000] - Radius for stations lookup
 * 
 * @returns {Object} Refueling plan
 * @returns {boolean} feasible - Whether the trip is possible
 * @returns {Array} planStops - List of refueling stops
 * @returns {Array} waypoints - Coordinates for navigation
 * @returns {number} totalCost - Total fuel cost in EUR
 * @returns {string} message - Status message
 */
router.post('/', async (req, res) => {
  try {
    const { 
      geometry, 
      stations: inputStations, 
      fuelType, 
      consumption, 
      tankCapacity, 
      currentFuel: startingFuel, 
      radiusMeters = 3000 
    } = req.body;

    console.log(`[Plan API] Request: fuelType=${fuelType}, consumption=${consumption}L/100km, tank=${tankCapacity}L, current=${startingFuel}L, radius=${radiusMeters}m, stationsProvided=${!!inputStations}`);

    // ===== VALIDATION SECTION =====

    // Validation: Check geometry
    if (!geometry || !geometry.coordinates) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'geometry with coordinates is required',
        hint: 'Provide a GeoJSON LineString representing the route'
      });
    }

    if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'geometry.coordinates must be an array with at least 2 points',
        received: geometry.coordinates?.length || 0
      });
    }

    // Validation: Check fuelType
    const validFuelTypes = ['95', '98', 'diesel'];
    if (!fuelType || !validFuelTypes.includes(fuelType)) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'fuelType must be one of: 95, 98, diesel',
        received: fuelType,
        validTypes: validFuelTypes
      });
    }

    // Validation: Check consumption
    const cons = Number(consumption);
    if (!consumption || isNaN(cons) || cons <= 0 || cons > 50) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'consumption must be a positive number between 0.1 and 50 L/100km',
        received: consumption,
        hint: 'Typical values: 5-15 L/100km for cars, 20-40 L/100km for trucks'
      });
    }

    // Validation: Check tankCapacity
    const tank = Number(tankCapacity);
    if (!tankCapacity || isNaN(tank) || tank <= 0 || tank > 500) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'tankCapacity must be a positive number between 1 and 500 liters',
        received: tankCapacity,
        hint: 'Typical values: 40-80L for cars, 100-400L for trucks'
      });
    }

    // Validation: Check currentFuel
    const current = Number(startingFuel);
    if (typeof startingFuel === 'undefined' || isNaN(current) || current < 0) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'currentFuel must be a non-negative number',
        received: startingFuel,
        hint: 'Specify how much fuel you have now (0 to tankCapacity)'
      });
    }

    if (current > tank) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'currentFuel cannot be greater than tankCapacity',
        currentFuel: current,
        tankCapacity: tank,
        hint: 'Current fuel must be less than or equal to tank capacity'
      });
    }

    // Validation: Check radiusMeters
    const radius = Number(radiusMeters);
    if (isNaN(radius) || radius < 100 || radius > 50000) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'radiusMeters must be between 100 and 50000',
        received: radiusMeters
      });
    }

    // ===== OBTAIN STATIONS =====

    let stations = inputStations;
    if (!stations) {
      try {
        // Fetch stations from /api/stations with timeout
        const url = `${req.protocol}://${req.get('host')}/api/stations`;
        console.log(`[Plan API] Fetching stations from ${url} with radius ${radius}m...`);
        
        const stRes = await axios.post(url, 
          { geometry, radiusMeters: radius },
          { 
            timeout: 35000, // 35 seconds timeout (slightly more than Overpass timeout)
            maxContentLength: 50 * 1024 * 1024, // 50MB max response
            maxBodyLength: 50 * 1024 * 1024 
          }
        );
        
        stations = (stRes.data && stRes.data.stations) || [];
        console.log(`[Plan API] Fetched ${stations.length} stations from /api/stations`);
      } catch (stationError) {
        console.error(`[Plan API] Failed to fetch stations:`, stationError.message);
        
        // If Overpass timeout (504), return specific error
        if (stationError.response?.status === 504 || stationError.code === 'ECONNABORTED') {
          return res.status(504).json({
            error: 'Gateway Timeout',
            message: 'Station search timed out. Try reducing search radius or simplifying route.',
            hint: 'Reduce radiusMeters parameter (currently ' + radius + 'm) or try a shorter route',
            feasible: false
          });
        }
        
        // For other errors, return empty stations and let algorithm handle it
        console.warn(`[Plan API] Continuing with 0 stations due to error`);
        stations = [];
      }
    } else {
      console.log(`[Plan API] Using ${stations.length} stations provided in request`);
    }

    // Filter stations that have price for fuelType
    stations = (stations || []).filter(s => 
      s.fuelPrices && 
      typeof s.fuelPrices[fuelType] === 'number' &&
      s.fuelPrices[fuelType] > 0
    );
    console.log(`[Plan API] ${stations.length} stations have valid price for ${fuelType}`);

    // Sort by distanceAlongRouteMeters first
    stations.sort((a, b) => (a.distanceAlongRouteMeters || 0) - (b.distanceAlongRouteMeters || 0));

    // ⚠️ LIMIT STATIONS TO PREVENT PERFORMANCE ISSUES
    const MAX_STATIONS = 150; // Increased for long routes
    if (stations.length > MAX_STATIONS) {
      console.warn(`[Plan API] Too many stations (${stations.length}), sampling ${MAX_STATIONS} evenly distributed`);
      
      // Sample stations evenly across the route
      const sampledStations = [];
      const step = stations.length / MAX_STATIONS;
      
      for (let i = 0; i < MAX_STATIONS; i++) {
        const index = Math.floor(i * step);
        if (index < stations.length) {
          sampledStations.push(stations[index]);
        }
      }
      
      stations = sampledStations;
      console.log(`[Plan API] Sampled to ${stations.length} stations evenly distributed along route`);
    }

    // ===== COMPUTE ROUTE DISTANCE =====

    const routeCoords = geometry.coordinates;
    const totalMeters = (function() {
      let sum = 0;
      for (let i = 0; i < routeCoords.length - 1; i++) {
        const a = routeCoords[i];
        const b = routeCoords[i + 1];
        const dx = a[0] - b[0];
        const dy = a[1] - b[1];
        
        // Approximate degrees to meters (equirectangular projection)
        const meanLat = (a[1] + b[1]) / 2 * Math.PI / 180;
        const mx = dx * Math.cos(meanLat) * 111000;
        const my = dy * 111000;
        sum += Math.sqrt(mx * mx + my * my);
      }
      return sum;
    })();

    console.log(`[Plan API] Route total distance: ${(totalMeters / 1000).toFixed(2)} km`);

    // ===== BUILD ORDERED STOPS LIST =====

    // Start and destination points
    const start = { 
      id: 'start', 
      latitude: routeCoords[0][1], 
      longitude: routeCoords[0][0], 
      distanceAlongRouteMeters: 0 
    };
    
    const dest = { 
      id: 'dest', 
      latitude: routeCoords[routeCoords.length - 1][1], 
      longitude: routeCoords[routeCoords.length - 1][0], 
      distanceAlongRouteMeters: Math.round(totalMeters) 
    };

    // Filter and sort stations along the route
    const validStations = stations.filter(s => 
      (s.distanceAlongRouteMeters || 0) >= 0 && 
      (s.distanceAlongRouteMeters || 0) <= dest.distanceAlongRouteMeters
    );

    console.log(`[Plan API] Valid stations along route: ${validStations.length}`);

    // ===== HELPER FUNCTIONS =====

    // Calculate liters needed for a distance
    function litersForMeters(meters) {
      const km = meters / 1000;
      return (km * cons) / 100;
    }

    // Calculate maximum range with given fuel
    function maxRangeMeters(fuelLiters) {
      return (fuelLiters / cons) * 100 * 1000;
    }

    // Build Available Zone from a position with given fuel
    function buildAvailableZone(fromPositionMeters, fuelLiters) {
      const range = maxRangeMeters(fuelLiters);
      return {
        startMeters: fromPositionMeters,
        endMeters: fromPositionMeters + range,
        fuelLiters: fuelLiters
      };
    }

    // Find stations within a zone, only AHEAD of current position
    function findStationsInZone(zone, currentPositionMeters = null) {
      const minPosition = currentPositionMeters !== null ? currentPositionMeters + 0.1 : zone.startMeters;
      return validStations.filter(s => {
        return s.distanceAlongRouteMeters > minPosition &&
               s.distanceAlongRouteMeters <= zone.endMeters;
      });
    }

    // Find cheapest station in zone
    function findCheapestStation(stationsInZone) {
      if (stationsInZone.length === 0) return null;
      
      let cheapest = stationsInZone[0];
      let cheapestPrice = cheapest.fuelPrices?.[fuelType] || Infinity;
      
      for (const s of stationsInZone) {
        const price = s.fuelPrices?.[fuelType];
        if (price && price < cheapestPrice) {
          cheapestPrice = price;
          cheapest = s;
        }
      }
      
      return { station: cheapest, price: cheapestPrice };
    }

    // Find stations cheaper than given price in zone
    function findCheaperStations(zone, maxPrice, currentPositionMeters = null) {
      const stationsInZone = findStationsInZone(zone, currentPositionMeters);
      return stationsInZone.filter(s => {
        const price = s.fuelPrices?.[fuelType];
        return price && price < maxPrice;
      });
    }

    // ===== NEW ALGORITHM IMPLEMENTATION =====

    const planStops = [];
    let iterationCount = 0;
    const MAX_ITERATIONS = 500;
    const safetyReserve = Math.max(1.0, tank * 0.02); // 2% of tank or 1L minimum

    console.log(`[Plan API] ===== STARTING NEW ALGORITHM =====`);
    console.log(`[Plan API] Route: ${(totalMeters/1000).toFixed(1)} km, Current fuel: ${current.toFixed(1)}L, Tank: ${tank}L, Consumption: ${cons}L/100km`);

    // ===== STEP 0: PRELIMINARY CHECK =====
    
    const totalLitersNeeded = litersForMeters(totalMeters);
    const maxRangeWithFullTank = maxRangeMeters(tank);
    console.log(`[Plan API] Total fuel needed: ${totalLitersNeeded.toFixed(2)}L`);
    console.log(`[Plan API] Max range with full tank (${tank}L): ${(maxRangeWithFullTank/1000).toFixed(1)} km`);

    // Check if current fuel is sufficient for the entire trip
    if (current >= totalLitersNeeded) {
      console.log(`[Plan API] ✓ No refueling needed! Current fuel (${current.toFixed(2)}L) covers the trip`);
      return res.json({
        feasible: true,
        noRefuelingNeeded: true,
        planStops: [],
        waypoints: [],
        totalCost: 0,
        totalLiters: 0,
        message: 'No refueling needed - current fuel is sufficient for the entire trip',
        tripInfo: {
          distanceKm: (totalMeters / 1000).toFixed(2),
          fuelNeededLiters: totalLitersNeeded.toFixed(2),
          currentFuelLiters: current.toFixed(2),
          remainingFuelLiters: (current - totalLitersNeeded).toFixed(2)
        }
      });
    }

    // Check if trip is possible with full tank
    if (totalMeters > maxRangeWithFullTank) {
      console.log(`[Plan API] ⚠️ Trip distance (${(totalMeters/1000).toFixed(1)} km) exceeds max range with full tank (${(maxRangeWithFullTank/1000).toFixed(1)} km)`);
      console.log(`[Plan API] Will need refueling stops...`);
    } else {
      console.log(`[Plan API] ✓ Trip is possible with full tank - distance ${(totalMeters/1000).toFixed(1)} km < max range ${(maxRangeWithFullTank/1000).toFixed(1)} km`);
      
      // If current fuel is not enough but full tank would be enough, we need exactly one refueling to full tank
      if (current < totalLitersNeeded) {
        console.log(`[Plan API] Current fuel (${current.toFixed(1)}L) not enough, but ${totalLitersNeeded.toFixed(1)}L < ${tank}L (tank capacity)`);
        console.log(`[Plan API] Strategy: Find closest station, fill tank once, and reach destination`);
      }
    }

    // Build AZ0 from starting fuel
    const AZ0 = buildAvailableZone(0, current);
    console.log(`[Plan API] AZ0: 0 -> ${(AZ0.endMeters/1000).toFixed(1)} km (current fuel: ${current.toFixed(1)}L)`);

    // Check if AZ0 reaches any station
    const stationsInAZ0 = findStationsInZone(AZ0);
    if (stationsInAZ0.length === 0) {
      console.error(`[Plan API] ✗ No stations reachable with current fuel (${current.toFixed(1)}L)`);
      const firstStation = validStations[0];
      const firstStationDist = firstStation ? firstStation.distanceAlongRouteMeters : 0;
      
      return res.json({
        feasible: false,
        cannotReachFirstStation: true,
        message: `Insufficient fuel to reach first station`,
        reachableDistance: (AZ0.endMeters/1000).toFixed(2),
        details: {
          currentFuel: current.toFixed(2),
          maxRangeWithCurrentFuel: (AZ0.endMeters/1000).toFixed(2) + ' km',
          firstStationDistance: firstStation ? (firstStationDist/1000).toFixed(2) + ' km' : 'N/A',
          firstStationName: firstStation ? firstStation.name : 'N/A',
          totalDistance: (totalMeters/1000).toFixed(2) + ' km'
        }
      });
    }

    // ===== STEP 1: FIND S1 (CHEAPEST IN AZ1) =====
    // Even if trip is possible with one tank, use full algorithm to find optimal (cheapest) refueling strategy
    
    console.log(`[Plan API] Using full algorithm to find cheapest refueling strategy`);
    
    // AZ1 is the same as AZ0 (zone we can reach with starting fuel)
    const cheapestInAZ1 = findCheapestStation(stationsInAZ0);
    if (!cheapestInAZ1) {
      console.error(`[Plan API] ✗ No valid stations in AZ0`);
      return res.json({
        feasible: false,
        message: 'No valid fuel stations found in reachable range'
      });
    }

    let currentStation = cheapestInAZ1.station;
    let currentPrice = cheapestInAZ1.price;
    let currentPositionMeters = 0;
    let currentFuel = current;

    console.log(`[Plan API] S1: ${currentStation.name} at ${(currentStation.distanceAlongRouteMeters/1000).toFixed(1)} km, price: ${currentPrice.toFixed(3)} EUR/L`);

    // ===== MAIN LOOP =====
    
    while (true) {
      iterationCount++;
      
      if (iterationCount > MAX_ITERATIONS) {
        console.error(`[Plan API] Maximum iterations exceeded!`);
        return res.status(500).json({ 
          error: 'Algorithm Error',
          message: 'Maximum iterations exceeded',
          hint: 'Route might be too complex'
        });
      }

      console.log(`[Plan API] --- Iteration ${iterationCount} ---`);
      console.log(`[Plan API] Current position: ${(currentPositionMeters/1000).toFixed(1)} km, fuel: ${currentFuel.toFixed(1)}L`);
      console.log(`[Plan API] Current station: ${currentStation.name} at ${(currentStation.distanceAlongRouteMeters/1000).toFixed(1)} km, price: ${currentPrice.toFixed(3)} EUR/L`);

      // Calculate fuel needed to reach current station
      const distToStation = currentStation.distanceAlongRouteMeters - currentPositionMeters;
      const fuelToStation = litersForMeters(distToStation);

      if (fuelToStation > currentFuel + 1e-6) {
        console.error(`[Plan API] ✗ Cannot reach station ${currentStation.name} - need ${fuelToStation.toFixed(2)}L, have ${currentFuel.toFixed(2)}L`);
        return res.json({
          feasible: false,
          message: `Cannot reach station ${currentStation.name} with available fuel`,
          details: {
            stationDistance: (currentStation.distanceAlongRouteMeters/1000).toFixed(2) + ' km',
            fuelNeeded: fuelToStation.toFixed(2) + ' L',
            fuelAvailable: currentFuel.toFixed(2) + ' L'
          }
        });
      }

      // Travel to station
      currentFuel -= fuelToStation;
      currentPositionMeters = currentStation.distanceAlongRouteMeters;
      
      console.log(`[Plan API] Arrived at ${currentStation.name}, fuel remaining: ${currentFuel.toFixed(2)}L`);

      // === BUILD AZn+1 (assuming full tank) ===
      const AZnext = buildAvailableZone(currentPositionMeters, tank);
      console.log(`[Plan API] AZ(n+1): ${(AZnext.startMeters/1000).toFixed(1)} -> ${(AZnext.endMeters/1000).toFixed(1)} km`);

      // === CHECK IF AZn+1 REACHES DESTINATION ===
      if (AZnext.endMeters >= dest.distanceAlongRouteMeters) {
        console.log(`[Plan API] AZ(n+1) reaches destination (${(dest.distanceAlongRouteMeters/1000).toFixed(1)} km)`);
        
        // Check for cheaper stations in zone
        const cheaperStations = findCheaperStations(AZnext, currentPrice, currentPositionMeters);
        
        if (cheaperStations.length === 0) {
          // No cheaper station, refuel just enough to reach destination
          const distToDest = dest.distanceAlongRouteMeters - currentPositionMeters;
          const fuelNeeded = litersForMeters(distToDest);
          const toBuy = Math.max(0, fuelNeeded - currentFuel + safetyReserve);
          
          if (toBuy > 0.1) {
            const cost = toBuy * currentPrice;
            console.log(`[Plan API] ✓ Final stop: buying ${toBuy.toFixed(2)}L to reach destination`);
            
            planStops.push({
              stationId: currentStation.id,
              stationName: currentStation.name || 'Unknown',
              latitude: currentStation.latitude,
              longitude: currentStation.longitude,
              buyLiters: +toBuy.toFixed(3),
              pricePerLiter: currentPrice,
              cost: +cost.toFixed(2),
              reason: 'final_stop'
            });
          }
          
          console.log(`[Plan API] ✓ Algorithm completed successfully`);
          break;
        } else {
          // Found cheaper station, continue normal logic
          console.log(`[Plan API] Found ${cheaperStations.length} cheaper stations before destination`);
        }
      }

      // === FIND CHEAPEST STATION IN AZn+1 ===
      const stationsInAZnext = findStationsInZone(AZnext, currentPositionMeters);
      console.log(`[Plan API] Stations in AZ(n+1): ${stationsInAZnext.length} (excluding current position)`);

      if (stationsInAZnext.length === 0) {
        console.error(`[Plan API] ✗ No stations in range from ${currentStation.name}`);
        return res.json({
          feasible: false,
          message: `No stations reachable from ${currentStation.name} with full tank`,
          details: {
            currentPosition: (currentPositionMeters/1000).toFixed(2) + ' km',
            maxRangeWithFullTank: (AZnext.endMeters/1000).toFixed(2) + ' km',
            destination: (dest.distanceAlongRouteMeters/1000).toFixed(2) + ' km'
          }
        });
      }

      const cheaperStationsInAZnext = findCheaperStations(AZnext, currentPrice, currentPositionMeters);
      console.log(`[Plan API] Cheaper stations in AZ(n+1): ${cheaperStationsInAZnext.length}`);

      // === CASE: FOUND CHEAPER STATION ===
      if (cheaperStationsInAZnext.length > 0) {
        // Choose the CLOSEST cheaper station (greedy approach for gradual price improvement)
        // This ensures we don't skip intermediate cheaper stations
        let nextStation = cheaperStationsInAZnext[0];
        let nextPrice = nextStation.fuelPrices?.[fuelType] || Infinity;
        let minDist = nextStation.distanceAlongRouteMeters;
        
        for (const s of cheaperStationsInAZnext) {
          if (s.distanceAlongRouteMeters < minDist) {
            minDist = s.distanceAlongRouteMeters;
            nextStation = s;
            nextPrice = s.fuelPrices?.[fuelType] || Infinity;
          }
        }
        
        console.log(`[Plan API] Found cheaper station: ${nextStation.name} at ${(nextStation.distanceAlongRouteMeters/1000).toFixed(1)} km, price: ${nextPrice.toFixed(3)} EUR/L (closest cheaper)`);
        
        // Refuel only enough to reach the cheaper station
        const distToNext = nextStation.distanceAlongRouteMeters - currentPositionMeters;
        const fuelNeeded = litersForMeters(distToNext);
        const toBuy = Math.max(0, fuelNeeded - currentFuel + safetyReserve);
        
        if (toBuy > 0.1) {
          const cost = toBuy * currentPrice;
          console.log(`[Plan API] Buying ${toBuy.toFixed(2)}L to reach cheaper station`);
          
          planStops.push({
            stationId: currentStation.id,
            stationName: currentStation.name || 'Unknown',
            latitude: currentStation.latitude,
            longitude: currentStation.longitude,
            buyLiters: +toBuy.toFixed(3),
            pricePerLiter: currentPrice,
            cost: +cost.toFixed(2),
            reason: 'cheaper_ahead'
          });
          
          currentFuel += toBuy;
        }
        
        // Move to cheaper station
        currentStation = nextStation;
        currentPrice = nextPrice;
        continue;
      }

      // === CASE: NO CHEAPER STATION IN AZn+1 ===
      // Find the cheapest station (even if more expensive)
      const cheapestInZone = findCheapestStation(stationsInAZnext);
      const Snext = cheapestInZone.station;
      const Pnext = cheapestInZone.price;
      
      console.log(`[Plan API] Cheapest in AZ(n+1): ${Snext.name} at ${(Snext.distanceAlongRouteMeters/1000).toFixed(1)} km, price: ${Pnext.toFixed(3)} EUR/L`);
      
      // === BUILD AZn+2 FROM Snext ===
      const AZnext2 = buildAvailableZone(Snext.distanceAlongRouteMeters, tank);
      console.log(`[Plan API] AZ(n+2): ${(AZnext2.startMeters/1000).toFixed(1)} -> ${(AZnext2.endMeters/1000).toFixed(1)} km`);
      
      const cheaperInAZnext2 = findCheaperStations(AZnext2, Pnext, Snext.distanceAlongRouteMeters);
      
      // === THREE-WAY CHECK: S1 < S2 < S3 ===
      if (cheaperInAZnext2.length > 0 && currentPrice < Pnext) {
        const Snext2 = findCheapestStation(cheaperInAZnext2).station;
        
        console.log(`[Plan API] Three-way scenario: current(${currentPrice.toFixed(3)}) < next(${Pnext.toFixed(3)}), found S3: ${Snext2.name}`);
        console.log(`[Plan API] Strategy: fill tank at current, partial refuel at next`);
        
        // Fill tank at current station
        const toBuy1 = Math.max(0, tank - currentFuel);
        if (toBuy1 > 0.1) {
          const cost1 = toBuy1 * currentPrice;
          console.log(`[Plan API] Buying ${toBuy1.toFixed(2)}L (full tank) at current station`);
          
          planStops.push({
            stationId: currentStation.id,
            stationName: currentStation.name || 'Unknown',
            latitude: currentStation.latitude,
            longitude: currentStation.longitude,
            buyLiters: +toBuy1.toFixed(3),
            pricePerLiter: currentPrice,
            cost: +cost1.toFixed(2),
            reason: 'fill_before_expensive'
          });
          
          currentFuel += toBuy1;
        }
        
        // Travel to Snext
        const distToSnext = Snext.distanceAlongRouteMeters - currentPositionMeters;
        const fuelToSnext = litersForMeters(distToSnext);
        currentFuel -= fuelToSnext;
        currentPositionMeters = Snext.distanceAlongRouteMeters;
        
        console.log(`[Plan API] Arrived at ${Snext.name}, fuel: ${currentFuel.toFixed(2)}L`);
        
        // Refuel only enough to reach Snext2
        const distToSnext2 = Snext2.distanceAlongRouteMeters - currentPositionMeters;
        const fuelToSnext2 = litersForMeters(distToSnext2);
        const toBuy2 = Math.max(0, fuelToSnext2 - currentFuel + safetyReserve);
        
        if (toBuy2 > 0.1) {
          const cost2 = toBuy2 * Pnext;
          console.log(`[Plan API] Buying ${toBuy2.toFixed(2)}L to reach S3`);
          
          planStops.push({
            stationId: Snext.id,
            stationName: Snext.name || 'Unknown',
            latitude: Snext.latitude,
            longitude: Snext.longitude,
            buyLiters: +toBuy2.toFixed(3),
            pricePerLiter: Pnext,
            cost: +cost2.toFixed(2),
            reason: 'pass_through_expensive'
          });
          
          currentFuel += toBuy2;
        }
        
        // Move to Snext2
        currentStation = Snext2;
        currentPrice = findCheapestStation([Snext2]).price;
        continue;
      }

      // === DEFAULT CASE: FILL TANK AND MOVE TO NEXT ===
      console.log(`[Plan API] Default: fill tank and move to ${Snext.name}`);
      
      const toBuy = Math.max(0, tank - currentFuel);
      if (toBuy > 0.1) {
        const cost = toBuy * currentPrice;
        console.log(`[Plan API] Buying ${toBuy.toFixed(2)}L (full tank)`);
        
        planStops.push({
          stationId: currentStation.id,
          stationName: currentStation.name || 'Unknown',
          latitude: currentStation.latitude,
          longitude: currentStation.longitude,
          buyLiters: +toBuy.toFixed(3),
          pricePerLiter: currentPrice,
          cost: +cost.toFixed(2),
          reason: 'fill_tank'
        });
        
        currentFuel += toBuy;
      }
      
      // Move to next station
      currentStation = Snext;
      currentPrice = Pnext;
    }

    // ===== BUILD RESPONSE =====

    const waypoints = planStops.map(p => ({ 
      latitude: p.latitude, 
      longitude: p.longitude 
    }));
    
    const totalCost = planStops.reduce((sum, p) => sum + (p.cost || 0), 0);
    const totalLiters = planStops.reduce((sum, p) => sum + (p.buyLiters || 0), 0);

    console.log(`[Plan API] Plan generated successfully:`);
    console.log(`  - Stops: ${planStops.length}`);
    console.log(`  - Total fuel: ${totalLiters.toFixed(2)}L`);
    console.log(`  - Total cost: ${totalCost.toFixed(2)} EUR`);
    console.log(`  - Avg price: ${(totalCost / totalLiters).toFixed(3)} EUR/L`);

    return res.json({ 
      feasible: true, 
      planStops, 
      waypoints, 
      totalCost: +totalCost.toFixed(2),
      totalLiters: +totalLiters.toFixed(2),
      averagePricePerLiter: +(totalCost / totalLiters).toFixed(3),
      message: 'Refueling plan generated successfully'
    });

  } catch (err) {
    console.error('[Plan API] Error:', err.message || err);
    console.error('[Plan API] Stack:', err.stack);
    
    // Handle specific errors
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        error: 'Service Unavailable',
        message: 'Could not connect to stations API',
        hint: 'Ensure the backend server is running',
        feasible: false
      });
    }
    
    // Handle timeout errors from axios
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return res.status(504).json({
        error: 'Gateway Timeout', 
        message: 'Request timed out while processing route',
        hint: 'Try a shorter route or reduce search radius',
        feasible: false
      });
    }
    
    // Handle axios errors with response
    if (err.response) {
      return res.status(err.response.status || 500).json({
        error: err.response.data?.error || 'External Service Error',
        message: err.response.data?.message || 'Error from external service',
        details: err.message,
        feasible: false
      });
    }

    return res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'An unexpected error occurred while generating refueling plan',
      details: err.message,
      feasible: false,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

module.exports = router;
