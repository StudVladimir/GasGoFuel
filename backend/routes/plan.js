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
      currentFuel, 
      radiusMeters = 3000 
    } = req.body;

    console.log(`[Plan API] Request: fuelType=${fuelType}, consumption=${consumption}L/100km, tank=${tankCapacity}L, current=${currentFuel}L, radius=${radiusMeters}m, stationsProvided=${!!inputStations}`);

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
    const current = Number(currentFuel);
    if (typeof currentFuel === 'undefined' || isNaN(current) || current < 0) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'currentFuel must be a non-negative number',
        received: currentFuel,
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

    // ⚠️ LIMIT STATIONS TO PREVENT PERFORMANCE ISSUES
    const MAX_STATIONS = 80; // Reduced from 100 for better performance
    if (stations.length > MAX_STATIONS) {
      console.warn(`[Plan API] Too many stations (${stations.length}), limiting to ${MAX_STATIONS} closest to route`);
      // Sort by distance along route (not distance to route) for better distribution
      stations = stations
        .sort((a, b) => (a.distanceAlongRouteMeters || 0) - (b.distanceAlongRouteMeters || 0))
        .slice(0, MAX_STATIONS);
      console.log(`[Plan API] Limited to ${stations.length} stations`);
    }

    // Sort by distanceAlongRouteMeters
    stations.sort((a, b) => (a.distanceAlongRouteMeters || 0) - (b.distanceAlongRouteMeters || 0));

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

    // Create full ordered list: start + stations + destination
    const ordered = [start]
      .concat(stations.filter(s => 
        (s.distanceAlongRouteMeters || 0) >= 0 && 
        (s.distanceAlongRouteMeters || 0) <= dest.distanceAlongRouteMeters
      ))
      .concat([dest]);

    console.log(`[Plan API] Ordered stops: ${ordered.length} (including start and destination)`);

    // ===== HELPER FUNCTIONS =====

    // Calculate liters needed for a distance
    function litersForMeters(meters) {
      const km = meters / 1000;
      return (km * cons) / 100;
    }

    // Check if we can reach from one point to another with given fuel
    function canReach(fromIndex, toIndex, fuelAmount) {
      if (toIndex >= ordered.length) return false;
      const dist = ordered[toIndex].distanceAlongRouteMeters - ordered[fromIndex].distanceAlongRouteMeters;
      return litersForMeters(dist) <= fuelAmount + 1e-6; // Small epsilon for floating point errors
    }

    // Find the farthest reachable station from current position
    function findFarthestReachable(fromIndex, fuelAmount) {
      let farthest = -1;
      for (let i = fromIndex + 1; i < ordered.length; i++) {
        if (canReach(fromIndex, i, fuelAmount)) {
          farthest = i;
        } else {
          break; // No need to check further, sorted by distance
        }
      }
      return farthest;
    }

    // Find cheapest station within range
    function findCheapestInRange(fromIndex, maxDistance) {
      let cheapest = null;
      let cheapestPrice = Infinity;
      
      for (let i = fromIndex + 1; i < ordered.length - 1; i++) { // Exclude destination
        const station = ordered[i];
        const dist = station.distanceAlongRouteMeters - ordered[fromIndex].distanceAlongRouteMeters;
        
        if (dist > maxDistance) break;
        
        const price = station.fuelPrices?.[fuelType];
        if (price && price < cheapestPrice) {
          cheapestPrice = price;
          cheapest = { index: i, price, dist };
        }
      }
      
      return cheapest;
    }

    // ===== GREEDY ALGORITHM FOR REFUELING PLAN =====

    const planStops = [];
    let posIndex = 0; // Current position in ordered array
    let fuel = current;
    const cap = tank;
    const safetyReserve = Math.max(1.0, cap * 0.02); // 2% of tank or 1L minimum
    let iterationCount = 0;
    const MAX_ITERATIONS = 1000; // Prevent infinite loops

    console.log(`[Plan API] Starting greedy algorithm from position 0 with ${fuel.toFixed(2)}L fuel`);

    // ===== CHECK IF REFUELING IS NEEDED =====
    const totalLitersNeeded = litersForMeters(totalMeters);
    if (fuel >= totalLitersNeeded) {
      console.log(`[Plan API] No refueling needed! Current fuel (${fuel.toFixed(2)}L) is sufficient for the trip (${totalLitersNeeded.toFixed(2)}L needed)`);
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
          currentFuelLiters: fuel.toFixed(2),
          remainingFuelLiters: (fuel - totalLitersNeeded).toFixed(2)
        }
      });
    }

    while (posIndex < ordered.length - 1) {
      iterationCount++;
      
      // Safety: prevent infinite loops
      if (iterationCount > MAX_ITERATIONS) {
        console.error(`[Plan API] Maximum iterations exceeded! Possible infinite loop.`);
        return res.status(500).json({ 
          error: 'Algorithm Error',
          message: 'Maximum iterations exceeded while calculating route',
          hint: 'Route might be too complex or contains errors'
        });
      }

      // Check if we can reach destination directly
      if (canReach(posIndex, ordered.length - 1, fuel)) {
        console.log(`[Plan API] Can reach destination directly from index ${posIndex}`);
        break;
      }

      // Find farthest reachable station without refueling
      const farthestReachable = findFarthestReachable(posIndex, fuel);
      
      if (farthestReachable === -1 || farthestReachable === posIndex) {
        // Cannot reach any station ahead
        const currentPos = ordered[posIndex];
        const nextStation = ordered[posIndex + 1];
        const distNeeded = nextStation.distanceAlongRouteMeters - currentPos.distanceAlongRouteMeters;
        const litersNeeded = litersForMeters(distNeeded);
        
        console.error(`[Plan API] Cannot reach next station from index ${posIndex}`);
        return res.json({ 
          feasible: false, 
          message: 'Cannot reach next station with current fuel',
          details: {
            currentPosition: currentPos.id,
            currentFuel: fuel.toFixed(2),
            nextStation: nextStation.id || nextStation.name,
            distanceToNext: (distNeeded / 1000).toFixed(2) + ' km',
            fuelNeeded: litersNeeded.toFixed(2) + ' L',
            shortage: (litersNeeded - fuel).toFixed(2) + ' L'
          }
        });
      }

      // Move to next station (not necessarily the farthest, but the nearest reachable)
      // Strategy: visit nearest station to make refueling decisions
      const nextIndex = posIndex + 1;
      
      if (nextIndex >= ordered.length - 1) {
        // Next is destination, but we already checked we can't reach it
        break;
      }

      // Travel to next station
      const distToNext = ordered[nextIndex].distanceAlongRouteMeters - ordered[posIndex].distanceAlongRouteMeters;
      const fuelUsed = litersForMeters(distToNext);
      fuel -= fuelUsed;

      if (fuel < -1e-6) {
        console.error(`[Plan API] Ran out of fuel traveling to index ${nextIndex}`);
        return res.json({ 
          feasible: false, 
          message: 'Ran out of fuel before reaching station'
        });
      }

      console.log(`[Plan API] Traveled from ${posIndex} to ${nextIndex}, used ${fuelUsed.toFixed(2)}L, fuel now: ${fuel.toFixed(2)}L`);

      // If we reached destination, break
      if (nextIndex === ordered.length - 1) {
        break;
      }

      // Now at station nextIndex, decide refueling strategy
      const currentStation = ordered[nextIndex];
      const currentPrice = currentStation.fuelPrices[fuelType];
      
      console.log(`[Plan API] At station ${currentStation.id} (${currentStation.name}), price: ${currentPrice} EUR/L`);

      // Calculate max range with full tank
      const maxRangeMeters = (cap / cons) * 100 * 1000; // Full tank range in meters

      // Find cheapest station within full tank range
      const cheaperStation = findCheapestInRange(nextIndex, maxRangeMeters);

      if (cheaperStation && cheaperStation.price < currentPrice) {
        // Found cheaper station ahead, refuel only enough to reach it (+ reserve)
        console.log(`[Plan API] Found cheaper station at index ${cheaperStation.index}, price ${cheaperStation.price} EUR/L`);
        
        const litersNeeded = litersForMeters(cheaperStation.dist);
        const desiredFuel = litersNeeded + safetyReserve;
        const toBuy = Math.max(0, Math.min(cap - fuel, desiredFuel - fuel));
        
        // Only add stop if meaningful amount of fuel is needed (>1.0L)
        if (toBuy > 1.0) {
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
          
          fuel += toBuy;
        }
        
        // Move to next station (NOT skip directly to prevent loops)
        // The algorithm will naturally reach the cheaper station
        posIndex = nextIndex;
        
      } else {
        // No cheaper station ahead, check if we can reach destination
        const distToDest = ordered[ordered.length - 1].distanceAlongRouteMeters - currentStation.distanceAlongRouteMeters;
        
        if (distToDest <= maxRangeMeters) {
          // Can reach destination from here, refuel only what's needed
          const litersNeeded = litersForMeters(distToDest);
          const toBuy = Math.max(0, Math.min(cap - fuel, litersNeeded - fuel + safetyReserve));
          
          // Only add stop if meaningful amount of fuel is needed (>1.0L)
          if (toBuy > 1.0) {
            const cost = toBuy * currentPrice;
            console.log(`[Plan API] Last stop: buying ${toBuy.toFixed(2)}L to reach destination`);
            
            planStops.push({ 
              stationId: currentStation.id,
              stationName: currentStation.name || 'Unknown',
              latitude: currentStation.latitude, 
              longitude: currentStation.longitude, 
              buyLiters: +toBuy.toFixed(3), 
              pricePerLiter: currentPrice, 
              cost: +cost.toFixed(2),
              reason: 'reach_destination'
            });
            
            fuel += toBuy;
          }
          
          // Move to destination
          fuel -= litersNeeded;
          posIndex = ordered.length - 1;
          break;
          
        } else {
          // Can't reach destination, fill tank and go to farthest/cheapest station
          const toBuy = Math.max(0, cap - fuel);
          
          // Only add stop if meaningful amount of fuel is needed (>1.0L)
          if (toBuy > 1.0) {
            const cost = toBuy * currentPrice;
            console.log(`[Plan API] Filling tank: ${toBuy.toFixed(2)}L`);
            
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
            
            fuel += toBuy;
          }
          
          // Move to next position
          posIndex = nextIndex;
        }
      }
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
