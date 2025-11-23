import React, { useState } from 'react';
import { View, Text, SafeAreaView, TextInput, Button, ActivityIndicator, StyleSheet, TouchableOpacity, Image } from 'react-native';
import StepsList from './StepsList';
import RouteMap from './RouteMap';
import SidePanel from './SidePanel';
import FuelStopsList from './FuelStopsList';
import { geocodeBothAddresses } from '../services/geocodeService';
import { getDirections, getFuelPlan, decodePolyline } from '../services/routeService';
import { RouteSegment, Station, PlanStop, Waypoint } from '../types';
import { mockVehicleConfig } from '../data/mockVehicleData';

export default function RoutePlanner() {
  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isStepsPanelOpen, setIsStepsPanelOpen] = useState(false);
  const [isFuelPanelOpen, setIsFuelPanelOpen] = useState(false);
  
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
          fuelType: mockVehicleConfig.fuelType,
          consumption: mockVehicleConfig.consumption,
          tankCapacity: mockVehicleConfig.tankCapacity,
          currentFuel: mockVehicleConfig.currentFuel,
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

          {/* Floating Action Buttons */}
          {route.length > 0 && (
            <View style={styles.fabContainer}>
              {/* Steps Button */}
              <TouchableOpacity
                style={styles.fab}
                onPress={() => setIsStepsPanelOpen(true)}
              >
                <Image
                  source={require('../assets/roadmap.png')}
                  style={styles.fabIcon}
                />
              </TouchableOpacity>

              {/* Fuel Stops Button */}
              <TouchableOpacity
                style={styles.fab}
                onPress={() => setIsFuelPanelOpen(true)}
              >
                <Image
                  source={require('../assets/gas-station.png')}
                  style={styles.fabIcon}
                />
              </TouchableOpacity>
            </View>
          )}

          {/* Side Panels */}
          <SidePanel
            isOpen={isStepsPanelOpen}
            onClose={() => setIsStepsPanelOpen(false)}
            title="Route Steps"
          >
            <StepsList steps={steps} />
          </SidePanel>

          <SidePanel
            isOpen={isFuelPanelOpen}
            onClose={() => setIsFuelPanelOpen(false)}
            title="Fuel Stops"
          >
            <FuelStopsList planStops={planStops} stations={stations} />
          </SidePanel>

          {/* Success Message for No Refueling */}
          {planStops.length === 0 && route.length > 0 && !loading && (
            <View style={styles.noRefuelBanner}>
              <Text style={styles.noRefuelText}>✓ No refueling needed</Text>
            </View>
          )}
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
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    gap: 12,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabIcon: {
    width: 32,
    height: 32,
    resizeMode: 'contain',
  },
  noRefuelBanner: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 80,
    backgroundColor: '#4caf50',
    padding: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  noRefuelText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
});
