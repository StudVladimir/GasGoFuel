const express = require('express');
const axios = require('axios');
const router = express.Router();

// POST /api/plan
// body: {
//  geometry: GeoJSON LineString (required),
//  stations: optional array (if not provided server will call /api/stations),
//  fuelType: '95'|'98'|'diesel' (required),
//  consumption: number L per 100km (required),
//  tankCapacity: number L (required),
//  currentFuel: number L (required),
//  radiusMeters: optional for stations lookup
// }
router.post('/', async (req, res) => {
  try {
  const { geometry, stations: inputStations, fuelType, consumption, tankCapacity, currentFuel, radiusMeters = 3000 } = req.body;

  console.log(`[plan] request: fuelType=${fuelType}, consumption=${consumption}, tankCapacity=${tankCapacity}, currentFuel=${currentFuel}, radiusMeters=${radiusMeters}, stationsProvided=${!!inputStations}`);

    if (!geometry || !geometry.coordinates) return res.status(400).json({ error: 'geometry required' });
    if (!fuelType || !consumption || !tankCapacity || typeof currentFuel === 'undefined') return res.status(400).json({ error: 'fuelType, consumption, tankCapacity and currentFuel are required' });

    // obtain stations if not provided
    let stations = inputStations;
    if (!stations) {
      const url = `${req.protocol}://${req.get('host')}/api/stations`;
      const stRes = await axios.post(url, { geometry, radiusMeters });
      stations = (stRes.data && stRes.data.stations) || [];
      console.log(`[plan] fetched ${stations.length} stations from /api/stations`);
    } else {
      console.log(`[plan] using ${stations.length} stations provided in request`);
    }

    // filter stations that have price for fuelType
  stations = (stations || []).filter(s => s.fuelPrices && typeof s.fuelPrices[fuelType] === 'number');
  console.log(`[plan] ${stations.length} stations have price for fuelType=${fuelType}`);

    // sort by distanceAlongRouteMeters
    stations.sort((a, b) => (a.distanceAlongRouteMeters || 0) - (b.distanceAlongRouteMeters || 0));

    // compute destination distance
    const routeCoords = geometry.coordinates;
    const totalMeters = (function() {
      let sum = 0;
      for (let i = 0; i < routeCoords.length - 1; i++) {
        const a = routeCoords[i];
        const b = routeCoords[i+1];
        const dx = a[0]-b[0];
        const dy = a[1]-b[1];
        // approximate degrees to meters via simple haversine-like for small distances
        const meanLat = (a[1]+b[1]) / 2 * Math.PI/180;
        const mx = dx * Math.cos(meanLat) * 111000;
        const my = (a[1]-b[1]) * 111000;
        sum += Math.sqrt(mx*mx + my*my);
      }
      return sum;
    })();

    // build stops array including start and destination
    const start = { id: 'start', latitude: routeCoords[0][1], longitude: routeCoords[0][0], distanceAlongRouteMeters: 0 };
    const dest = { id: 'dest', latitude: routeCoords[routeCoords.length-1][1], longitude: routeCoords[routeCoords.length-1][0], distanceAlongRouteMeters: Math.round(totalMeters) };

    // create full ordered list: only stations between start and dest
  const ordered = [start].concat(stations.filter(s => (s.distanceAlongRouteMeters || 0) >= 0 && (s.distanceAlongRouteMeters || 0) <= dest.distanceAlongRouteMeters)).concat([dest]);
  console.log(`[plan] ordered stops count=${ordered.length}, route totalMeters=${dest.distanceAlongRouteMeters}`);

    // helper: liters needed for meters
    function litersForMeters(meters) {
      const km = meters/1000;
      return (km * consumption) / 100;
    }

    const planStops = [];
    let posIndex = 0; // start index in ordered
    let fuel = Number(currentFuel);
    const cap = Number(tankCapacity);

    // find first station we can reach from start with current fuel
    function canReachDistance(fromIndex, targetIndex, fuelAmount) {
      const dist = (ordered[targetIndex].distanceAlongRouteMeters || 0) - (ordered[fromIndex].distanceAlongRouteMeters || 0);
      return litersForMeters(dist) <= fuelAmount + 1e-6;
    }

    // iterate until destination
    while (posIndex < ordered.length -1) {
      // if we can reach destination with current fuel -> done
      if (canReachDistance(posIndex, ordered.length-1, fuel)) break;

      // find next station index reachable without refuel
      let nextReachable = -1;
      for (let j = posIndex+1; j < ordered.length; j++) {
        if (canReachDistance(posIndex, j, fuel)) nextReachable = j;
        else break;
      }

      if (nextReachable === -1) {
        // cannot reach even the immediate next station with current fuel -> fail
        console.log(`[plan] cannot reach next station from index=${posIndex} with fuel=${fuel.toFixed(3)}L`);
        return res.json({ feasible: false, message: 'Cannot reach next station with current fuel' });
      }

      // travel to the next reachable station (the nearest one we reach without refuel ? take the nearest reachable)
      // We will move to the nearest station ahead (posIndex+1) that is within reach to then decide refuel there.
  const arriveIndex = posIndex + 1;
  console.log(`[plan] moving from index=${posIndex} to arriveIndex=${arriveIndex}; fuel before travel=${fuel.toFixed(3)}L`);
      const distToArrive = (ordered[arriveIndex].distanceAlongRouteMeters || 0) - (ordered[posIndex].distanceAlongRouteMeters || 0);
      const needLiters = litersForMeters(distToArrive);
      fuel -= needLiters;
      if (fuel < -1e-6) {
        console.log(`[plan] ran out of fuel before reaching arriveIndex=${arriveIndex}`);
        return res.json({ feasible: false, message: 'Ran out of fuel before reaching station' });
      }

      // if arriveIndex is destination, break
      if (arriveIndex === ordered.length -1) break;

  // Now at station arriveIndex, decide how much to buy
      const curStation = ordered[arriveIndex];
      const price = curStation.fuelPrices[fuelType];
  console.log(`[plan] arrived at station id=${curStation.id} index=${arriveIndex} price=${price} distanceAlong=${curStation.distanceAlongRouteMeters}`);

      // determine max distance reachable if we fill to capacity here
      const maxRangeMeters = (cap * 100 / consumption) * 1000; // liters -> km -> meters

      // find first cheaper station within maxRangeMeters
      let targetIndex = -1;
      for (let k = arriveIndex+1; k < ordered.length; k++) {
        const distFromHere = (ordered[k].distanceAlongRouteMeters || 0) - (ordered[arriveIndex].distanceAlongRouteMeters || 0);
        if (distFromHere > maxRangeMeters) break;
        const p = ordered[k].fuelPrices ? ordered[k].fuelPrices[fuelType] : Infinity;
        if (p < price) { targetIndex = k; break; }
      }

      if (targetIndex !== -1) {
        console.log(`[plan] found cheaper station at index=${targetIndex} price=${ordered[targetIndex].fuelPrices[fuelType]}`);
        // buy only enough to reach targetIndex
        const distToTarget = (ordered[targetIndex].distanceAlongRouteMeters || 0) - (ordered[arriveIndex].distanceAlongRouteMeters || 0);
        const litersNeeded = litersForMeters(distToTarget);
  // add small reserve to avoid arriving with exactly zero fuel which may prevent reaching next station
  const reserveLiters = 1.0;
  const desiredBuy = Math.max(0, litersNeeded - fuel + reserveLiters);
  const toBuy = Math.max(0, Math.min(cap - fuel, desiredBuy));
  const cost = +(toBuy * price).toFixed(3);
        if (toBuy > 0) {
          console.log(`[plan] buying ${toBuy.toFixed(3)}L at station id=${curStation.id} price=${price}`);
          planStops.push({ stationId: curStation.id, latitude: curStation.latitude, longitude: curStation.longitude, buyLiters: +toBuy.toFixed(3), pricePerLiter: price, cost });
          fuel += toBuy;
        }
        // then drive to targetIndex by simulating jumps through intermediate stations without stopping
        const distToNext = (ordered[targetIndex].distanceAlongRouteMeters || 0) - (ordered[arriveIndex].distanceAlongRouteMeters || 0);
        const need = litersForMeters(distToNext);
        fuel -= need;
        if (fuel < -1e-6) return res.json({ feasible: false, message: 'Ran out of fuel before reaching target station' });
        posIndex = targetIndex;
      } else {
        console.log(`[plan] no cheaper station within range from index=${arriveIndex}, considering filling strategy`);
        // no cheaper station within full tank range -> either fill to reach destination if possible, or fill full and go to the best reachable station
        const distToDest = (ordered[ordered.length-1].distanceAlongRouteMeters || 0) - (ordered[arriveIndex].distanceAlongRouteMeters || 0);
        if (distToDest <= maxRangeMeters) {
          // buy enough to reach destination
          const litersNeeded = litersForMeters(distToDest);
          const toBuy = Math.max(0, Math.min(cap - fuel, litersNeeded - fuel));
          const cost = +(toBuy * price).toFixed(3);
          if (toBuy > 0) {
            console.log(`[plan] buying ${toBuy.toFixed(3)}L at last station id=${curStation.id} to reach destination`);
            planStops.push({ stationId: curStation.id, latitude: curStation.latitude, longitude: curStation.longitude, buyLiters: +toBuy.toFixed(3), pricePerLiter: price, cost });
          }
          fuel += toBuy;
          // reach destination
          fuel -= litersForMeters(distToDest);
          posIndex = ordered.length -1;
          break;
        } else {
          // pick the furthest station within maxRangeMeters (greedy), or the cheapest among those
          let candidates = [];
          for (let k = arriveIndex+1; k < ordered.length; k++) {
            const distFromHere = (ordered[k].distanceAlongRouteMeters || 0) - (ordered[arriveIndex].distanceAlongRouteMeters || 0);
            if (distFromHere <= maxRangeMeters) candidates.push({ idx: k, dist: distFromHere, price: ordered[k].fuelPrices ? ordered[k].fuelPrices[fuelType] : Infinity });
            else break;
          }
          if (candidates.length === 0) {
            console.log(`[plan] no candidates within maxRangeMeters=${maxRangeMeters} from station index=${arriveIndex}`);
            return res.json({ feasible: false, message: 'No reachable stations within tank capacity' });
          }
          // choose cheapest among candidates; tie-breaker farthest
          candidates.sort((a,b) => a.price - b.price || b.dist - a.dist);
          const chosen = candidates[0];
          // fill full tank here
          const toBuy = Math.max(0, cap - fuel);
          const cost = +(toBuy * price).toFixed(3);
          if (toBuy > 0) {
            console.log(`[plan] filling full ${toBuy.toFixed(3)}L at station id=${curStation.id} price=${price}`);
            planStops.push({ stationId: curStation.id, latitude: curStation.latitude, longitude: curStation.longitude, buyLiters: +toBuy.toFixed(3), pricePerLiter: price, cost });
          }
          fuel += toBuy;
          // drive to chosen.idx
          const distToChosen = chosen.dist;
          const need = litersForMeters(distToChosen);
          fuel -= need;
          if (fuel < -1e-6) return res.json({ feasible: false, message: 'Ran out of fuel before reaching chosen station' });
          posIndex = chosen.idx;
        }
      }
    }

  // build waypoints list from planStops
  const waypoints = planStops.map(p => ({ latitude: p.latitude, longitude: p.longitude }));
  const totalCost = planStops.reduce((s, p) => s + (p.cost || 0), 0);
  console.log(`[plan] generated planStops=${planStops.length}, waypoints=${waypoints.length}, totalCost=${totalCost.toFixed(3)}`);

  return res.json({ feasible: true, planStops, waypoints, totalCost, message: 'Plan generated' });
  } catch (err) {
    console.error('Plan error', err && err.message);
    return res.status(500).json({ error: 'Failed to generate plan' });
  }
});

module.exports = router;
