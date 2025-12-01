import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, Keyboard, Button } from 'react-native';
import StepsList from './StepsList';
import RouteMap from './RouteMap';
import SidePanel from './SidePanel';
import FuelStopsList from './FuelStopsList';
import LoadingAnimation from './LoadingAnimation';
import { geocodeBothAddresses } from '../services/geocodeService';
import { getDirections, getFuelPlan, decodePolyline } from '../services/routeService';
import { RouteSegment, Station, PlanStop, Waypoint } from '../types';
import { mockVehicleConfig, mockVehicleConfigs } from '../data/mockVehicleData';
import Toast from 'react-native-toast-message';
import { useNavigation } from "@react-navigation/native";

export default function RoutePlanner() {
  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isStepsPanelOpen, setIsStepsPanelOpen] = useState(false);
  const [isFuelPanelOpen, setIsFuelPanelOpen] = useState(false);
  
  // User Input
  const [originText, setOriginText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [searchRadius, setSearchRadius] = useState(2500); // 2.5 km by default (reduced to avoid timeouts)
  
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
    Keyboard.dismiss(); // Close keyboard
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
          fuelType: mockVehicleConfigs.lowFuel.fuelType,
          consumption: mockVehicleConfigs.lowFuel.consumption,
          tankCapacity: mockVehicleConfigs.lowFuel.tankCapacity,
          currentFuel: mockVehicleConfigs.lowFuel.currentFuel,
          radiusMeters: searchRadius,
        });
        
        // Check if no refueling is needed
        if (planJson.noRefuelingNeeded) {
          console.log('[RoutePlanner] No refueling needed!', planJson.message);
          setPlannedWaypoints([]);
          setPlanStops([]);
          setStations([]);
          // Don't set error - will show green banner instead
        } else if (planJson.feasible === false || planJson.cannotReachFirstStation) {
          console.warn('[RoutePlanner] Cannot reach first station or not feasible:', planJson.message);
          const msg = planJson.message || 'Insufficient fuel to reach first station';
          const details = planJson.reachableDistance ? ` Max reachable: ${planJson.reachableDistance} km` : '';
          setError(`⚠️ ${msg}${details}`);
          setPlannedWaypoints([]);
          setPlanStops([]);
          setStations([]);
          // Route stays visible on map
        } else if (planJson.waypoints) {
          console.log('[RoutePlanner] Plan feasible:', planJson.feasible, 'stops:', planJson.planStops?.length || 0);
          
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
        
        // Check if it's a timeout error
        if (planError.message?.includes('timed out') || planError.message?.includes('504')) {
          setError('⏱️ Station search timed out. Showing route without fuel stops.');
        } else {
          setError(`⚠️ Fuel planning unavailable: ${planError.message}`);
        }
        // Continue showing route even if plan fails
      }
      
    } catch (err: any) {
      console.error('[RoutePlanner] Error:', err);
      setError(err?.message || 'Route loading error');
    } finally {
      setLoading(false);
    }
  }

  // show login toast at the start
  const navigation = useNavigation();

  useEffect(() => {
    Toast.show({
      type: "info",
      text1: "Login Required",
      text2: "You need to log in to continue.",
      position: "bottom",
      autoHide: false, // Keep it visible until user dismisses
      onPress: () => {
        navigation.navigate("Authentication");
        Toast.hide(); // User can dismiss manually
      },
    });
  }, []);

  return (
    <View style={styles.container}>
      {/* Full-screen Map */}
      <RouteMap
        route={route}
        distance={distance}
        duration={duration}
        loading={loading}
        error={error}
        stations={stations}
        plannedWaypoints={plannedWaypoints}
      />

      {/* Origin Input */}
      <View style={styles.originInput}>
        <View style={styles.greenDot} />
        <TextInput
          placeholder="Origin"
          placeholderTextColor="#999"
          value={originText}
          onChangeText={setOriginText}
          style={styles.input}
        />
      </View>

      {/* Destination Input with Search Button */}
      <View style={styles.destinationInput}>
        <View style={styles.redDot} />
        <TextInput
          placeholder="Destination"
          placeholderTextColor="#999"
          value={destinationText}
          onChangeText={setDestinationText}
          style={styles.input}
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={findRoute}
          disabled={loading || !originText || !destinationText}
        >
          <Text style={styles.searchButtonText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Only show error if it's NOT a warning (warnings shown in banner below) */}
      {error && !error.includes('⚠️') && !error.includes('✓') && (
        <Text style={styles.error}>{error}</Text>
      )}

      {/* Loading Animation */}
      {loading && <LoadingAnimation />}

      {/* Distance/Time Info Box */}
      {route.length > 0 && (
        <View style={styles.infoBox}>
          <Text style={styles.infoDistance}>{(distance / 1000).toFixed(1)} km</Text>
          <Text style={styles.infoTime}>⏱ {Math.round(duration / 60)} min</Text>
        </View>
      )}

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
      {planStops.length === 0 && route.length > 0 && !loading && !error && (
        <View style={styles.noRefuelBanner}>
          <Text style={styles.noRefuelText}>✓ No refueling needed</Text>
        </View>
      )}
      
      {/* Warning Message for Insufficient Fuel */}
      {route.length > 0 && error && error.includes('⚠️') && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>{error}</Text>
        </View>
      )}

      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  originInput: {
    position: 'absolute',
    top: 70,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(50, 50, 50, 0.9)',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 100,
  },
  destinationInput: {
    position: 'absolute',
    top: 135,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(50, 50, 50, 0.9)',
    borderRadius: 25,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 100,
  },
  greenDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4caf50',
    marginRight: 12,
  },
  redDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#f44336',
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    padding: 0,
    width: '100%'
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 24,
    backgroundColor: '#767676ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    fontSize: 20,
  },
  loader: {
    position: 'absolute',
    top: 200,
    alignSelf: 'center',
    zIndex: 101,
  },
  error: {
    position: 'absolute',
    top: 200,
    left: 20,
    right: 20,
    color: '#ff5252',
    fontSize: 12,
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 8,
    borderRadius: 8,
    zIndex: 101,
  },
  infoBox: {
    position: 'absolute',
    top: 135,
    right: 20,
    backgroundColor: 'rgba(50, 50, 50, 0.9)',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minWidth: 120,
    height: 58,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 99,
  },
  infoDistance: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  infoTime: {
    color: '#fff',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 40,
    gap: 12,
    zIndex: 98,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    bottom: 150,
    left: 20,
    right: 90,
    backgroundColor: 'rgba(76, 175, 80, 0.95)',
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 97,
  },
  noRefuelText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
  warningBanner: {
    position: 'absolute',
    bottom: 150,
    left: 20,
    right: 90,
    backgroundColor: 'rgba(255, 152, 0, 0.95)',
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 97,
  },
  warningText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
  },
});
