import React, { useState } from 'react';
import { View, Text, SafeAreaView, TextInput, Button, ActivityIndicator, StyleSheet, Switch, ScrollView } from 'react-native';
import StepsList from './StepsList';
import RouteMap from './RouteMap';
import { geocodeBothAddresses } from '../services/geocodeService';
import { getDirections, getFuelPlan, decodePolyline } from '../services/routeService';
import { RouteSegment, Station, PlanStop, Waypoint, VehicleConfig } from '../types';

export default function RoutePlanner() {
  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSteps, setShowSteps] = useState(true);
  
  // User Input
  const [originText, setOriginText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [searchRadius, setSearchRadius] = useState(3000); // 3 km by default
  
  // Route Data
  const [route, setRoute] = useState<RouteSegment[]>([]);
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);
  const [steps, setSteps] = useState<any[]>([]);
  
  // Fuel Planning Data
  const [stations, setStations] = useState<Station[]>([]);
  const [plannedWaypoints, setPlannedWaypoints] = useState<Waypoint[]>([]);
  const [planStops, setPlanStops] = useState<PlanStop[]>([]);
  
  // Vehicle configuration (hardcoded for now, can be extracted to separate component)
  const vehicleConfig: VehicleConfig = {
    fuelType: '95',
    consumption: 7.0,
    tankCapacity: 50,
    currentFuel: 10,
  };

  /**
   * Clear all previous route data
   */
  function clearRouteData() {
    setRoute([]);
    setDistance(0);
    setDuration(0);
    setSteps([]);
    setStations([]);
    setPlannedWaypoints([]);
    setPlanStops([]);
  }

  /**
   * Extract steps from OSRM directions response
   */
  function extractSteps(dirJson: any): any[] {
    const extracted: any[] = [];
    if (dirJson.routes?.[0]?.legs && Array.isArray(dirJson.routes[0].legs)) {
      dirJson.routes[0].legs.forEach((leg: any, legIndex: number) => {
        if (leg.steps && Array.isArray(leg.steps)) {
          leg.steps.forEach((s: any, idx: number) => {
            extracted.push({
              legIndex,
              stepIndex: idx,
              distance: s.distance,
              duration: s.duration,
              name: s.name,
              maneuver: s.maneuver,
              raw: s,
            });
          });
        }
      });
    }
    return extracted;
  }

  /**
   * Update route display with directions response
   */
  function updateRouteDisplay(dirJson: any) {
    if (dirJson.routes?.[0]) {
      const points = dirJson.routes[0].geometry.coordinates.map((pair: any) => ({
        latitude: pair[1],
        longitude: pair[0],
      }));
      setRoute(points);
      setDistance(dirJson.routes[0].distance);
      setDuration(dirJson.routes[0].duration);
      
      const extractedSteps = extractSteps(dirJson);
      setSteps(extractedSteps);
      
      return dirJson.routes[0];
    }
    return null;
  }

  /**
   * Main route finding function
   */
  async function findRoute() {
    setError('');
    setLoading(true);
    clearRouteData();
    
    try {
      // Step 1: Geocode both addresses
      console.log('[RoutePlanner] Geocoding addresses...');
      const { origin, destination } = await geocodeBothAddresses(originText, destinationText);
      
      // Step 2: Get initial directions
      console.log('[RoutePlanner] Getting directions...');
      const dirJson = await getDirections(
        { latitude: origin.latitude, longitude: origin.longitude },
        { latitude: destination.latitude, longitude: destination.longitude }
      );
      
      const routeData = updateRouteDisplay(dirJson);
      if (!routeData) {
        setError('Route not found');
        return;
      }
      
      // Step 3: Get fuel plan with stations
      console.log('[RoutePlanner] Getting fuel plan...');
      try {
        const planJson = await getFuelPlan({
          geometry: routeData.geometry,
          fuelType: vehicleConfig.fuelType,
          consumption: vehicleConfig.consumption,
          tankCapacity: vehicleConfig.tankCapacity,
          currentFuel: vehicleConfig.currentFuel,
          radiusMeters: searchRadius,
        });
        
        // Check if no refueling is needed
        if (planJson.noRefuelingNeeded) {
          console.log('[RoutePlanner] No refueling needed!', planJson.message);
          setPlannedWaypoints([]);
          setPlanStops([]);
          setStations([]);
        } else if (planJson.waypoints) {
          console.log('[RoutePlanner] Plan feasible:', planJson.feasible, 'stops:', planJson.planStops?.length || 0);
          
          if (planJson.feasible === false) {
            console.warn('[RoutePlanner] Not feasible:', planJson.message, planJson.details);
          }
          
          setPlannedWaypoints(planJson.waypoints || []);
          setPlanStops(planJson.planStops || []);
          
          // Step 4: If plan suggests waypoints, get updated route
          if (planJson.waypoints.length > 0) {
            console.log('[RoutePlanner] Getting route with', planJson.waypoints.length, 'waypoints...');
            const dirWithWp = await getDirections(
              { latitude: origin.latitude, longitude: origin.longitude },
              { latitude: destination.latitude, longitude: destination.longitude },
              planJson.waypoints.map((w: any) => ({ 
                latitude: w.latitude, 
                longitude: w.longitude 
              }))
            );
            
            updateRouteDisplay(dirWithWp);
          }
        }
      } catch (planError: any) {
        console.error('[RoutePlanner] Plan fetch failed:', planError.message || planError);
        // Continue showing route even if plan fails
      }
      
    } catch (err: any) {
      console.error('[RoutePlanner] Error:', err);
      setError(err?.message || 'Route loading error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={styles.container}>
        <Text style={styles.title}>Find route by address</Text>

        <TextInput
          placeholder="Origin (city or address)"
          value={originText}
          onChangeText={setOriginText}
          style={styles.input}
        />

        <TextInput
          placeholder="Destination (city or address)"
          value={destinationText}
          onChangeText={setDestinationText}
          style={styles.input}
        />

        <View style={{ width: '100%', marginTop: 12 }}>
          <Text style={{ marginBottom: 4 }}>
            Search radius: {searchRadius}m ({(searchRadius / 1000).toFixed(1)} km)
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button
              title="300m"
              onPress={() => setSearchRadius(300)}
              color={searchRadius === 300 ? '#007AFF' : '#888'}
            />
            <Button
              title="1km"
              onPress={() => setSearchRadius(1000)}
              color={searchRadius === 1000 ? '#007AFF' : '#888'}
            />
            <Button
              title="3km"
              onPress={() => setSearchRadius(3000)}
              color={searchRadius === 3000 ? '#007AFF' : '#888'}
            />
            <Button
              title="5km"
              onPress={() => setSearchRadius(5000)}
              color={searchRadius === 5000 ? '#007AFF' : '#888'}
            />
          </View>
        </View>

        <Button
          title="Find route"
          onPress={findRoute}
          disabled={loading || !originText || !destinationText}
        />

        {loading && <ActivityIndicator style={{ marginTop: 10 }} />}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={{ flex: 1, width: '100%' }}>
          <RouteMap
            route={route}
            distance={distance}
            duration={duration}
            loading={loading}
            error={error}
            stations={stations}
            plannedWaypoints={plannedWaypoints}
          />

          <View style={styles.toggleContainer}>
            <Text style={{ marginRight: 8 }}>Show steps</Text>
            <Switch value={showSteps} onValueChange={setShowSteps} />
          </View>

          {showSteps && (
            <StepsList
              steps={steps}
              onStepPress={(s) => {
                /* placeholder for centering map */
              }}
            />
          )}

          <View style={{ marginTop: 8 }}>
            {planStops.length === 0 && route.length > 0 && !loading ? (
              <View style={styles.noRefuelBox}>
                <Text style={styles.noRefuelTitle}>✓ No refueling needed!</Text>
                <Text style={styles.noRefuelText}>
                  Your current fuel is sufficient for this trip.
                </Text>
              </View>
            ) : planStops.length > 0 ? (
              <>
                <Text style={{ fontWeight: 'bold' }}>
                  Planned stops: {planStops.length}
                </Text>
                <ScrollView style={{ maxHeight: 120 }}>
                  {planStops.map((st, idx) => {
                    const found = stations.find((s) => s.id === st.stationId);
                    return (
                      <View key={`plan-${idx}`} style={{ paddingVertical: 4 }}>
                        <Text>
                          {found?.name || st.stationName || `Stop ${idx + 1}`} — buy{' '}
                          {st.buyLiters?.toFixed(2)} L — cost {st.cost?.toFixed(2)} EUR
                        </Text>
                      </View>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
  },
  title: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 20,
    fontWeight: 'bold',
  },
  input: {
    width: '100%',
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 6,
    padding: 8,
    marginTop: 12,
  },
  error: {
    color: 'red',
    marginTop: 8,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    width: '100%',
    justifyContent: 'flex-start',
  },
  noRefuelBox: {
    backgroundColor: '#e8f5e9',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4caf50',
  },
  noRefuelTitle: {
    color: '#2e7d32',
    fontWeight: 'bold',
    fontSize: 16,
  },
  noRefuelText: {
    color: '#2e7d32',
    marginTop: 4,
  },
});
