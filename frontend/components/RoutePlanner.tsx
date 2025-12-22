import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, Keyboard, Button, Animated, Easing } from 'react-native';
import StepsList from './StepsList';
import RouteMap from './RouteMap';
import SidePanel from './SidePanel';
import FuelStopsList from './FuelStopsList';
import LoadingAnimation from './LoadingAnimation';
import AutocompleteDropdown from './AutocompleteDropdown';
import VehicleSelector from './VehicleSelector';
import InlineRecentSearches from './InlineRecentSearches';
import { geocodeBothAddresses, searchLocations } from '../services/geocodeService';
import { getDirections, getFuelPlan, decodePolyline } from '../services/routeService';
import { RouteSegment, Station, PlanStop, Waypoint, GeocodeResult } from '../types';
import { Vehicle } from '../types/vehicle';
import { SearchHistoryItem } from '../types/searchHistory';
import { mockVehicleConfig, mockVehicleConfigs } from '../data/mockVehicleData';
import { vehicleService } from '../services/vehicleService';
import { searchHistoryService } from '../services/searchHistoryService';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useAuth } from '../contexts/AuthContext';
import { debounce } from '../utils/debounce';
import { RootStackParamList } from '../types';

type RouteProps = RouteProp<RootStackParamList, 'Home'>;

export default function RoutePlanner() {
  const navigation = useNavigation<any>();
  const navRoute = useRoute<RouteProps>();
  const { isAuthenticated } = useAuth();
  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isStepsPanelOpen, setIsStepsPanelOpen] = useState(false);
  const [isFuelPanelOpen, setIsFuelPanelOpen] = useState(false);
  const [isGuestBannerDismissed, setIsGuestBannerDismissed] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  // Auto-hide timer ref
  const hideTimer = useRef<NodeJS.Timeout | undefined>(undefined);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    };
  }, []);

  // User Input
  const [originText, setOriginText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [searchRadius, setSearchRadius] = useState(2500); // 2.5 km by default (reduced to avoid timeouts)

  // Handle navigation params from search history
  useEffect(() => {
    if (navRoute.params) {
      if (navRoute.params.origin) {
        setOriginText(navRoute.params.origin);
      }
      if (navRoute.params.destination) {
        setDestinationText(navRoute.params.destination);
      }
      // If coordinates are provided, we could auto-trigger search here
      // For now, user needs to click search button
    }
  }, [navRoute.params]);

  // Route Data
  const [route, setRoute] = useState<RouteSegment[]>([]);
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);
  const [steps, setSteps] = useState<any[]>([]);

  // Fuel Planning Data
  const [stations, setStations] = useState<Station[]>([]);
  const [plannedWaypoints, setPlannedWaypoints] = useState<Waypoint[]>([]);
  const [planStops, setPlanStops] = useState<PlanStop[]>([]);

  // Autocomplete state
  const [originSuggestions, setOriginSuggestions] = useState<GeocodeResult[]>([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState<GeocodeResult[]>([]);
  const [showOriginDropdown, setShowOriginDropdown] = useState(false);
  const [showDestinationDropdown, setShowDestinationDropdown] = useState(false);
  const [isSearchingOrigin, setIsSearchingOrigin] = useState(false);
  const [isSearchingDestination, setIsSearchingDestination] = useState(false);

  // Vehicle state
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [fuelLevel, setFuelLevel] = useState<'full' | '3/4' | '1/2' | '1/4' | 'empty'>('full');

  /**
   * Calculate current fuel in liters based on selected level
   */
  const calculateCurrentFuel = useCallback((): number => {
    if (!selectedVehicle) return 0;
    // Default to 50L if not specified (backward compatibility)
    const capacity = selectedVehicle.tankCapacityL || 50;
    const multipliers = {
      'full': 1.0,
      '3/4': 0.75,
      '1/2': 0.5,
      '1/4': 0.25,
      'empty': 0
    };
    return capacity * multipliers[fuelLevel];
  }, [selectedVehicle, fuelLevel]);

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
      console.log('[RoutePlanner] Geocoded:', origin.display_name, '→', destination.display_name);

      // Step 2: Get directions
      console.log('[RoutePlanner] Fetching directions...');
      const routeData = await getDirections(
        { latitude: origin.latitude, longitude: origin.longitude },
        { latitude: destination.latitude, longitude: destination.longitude }
      );

      // Update route display
      const displayedRoute = updateRouteDisplay(routeData);
      if (!displayedRoute) {
        throw new Error('No route found');
      }

      // Save to search history after successful route
      saveSearchToHistory(origin, destination, displayedRoute);

      // Step 3: Get fuel plan with stations
      console.log('[RoutePlanner] Getting fuel plan...');

      console.log({
        fuelType: selectedVehicle?.fuelType || mockVehicleConfigs.lowFuel.fuelType,
        consumption: selectedVehicle?.efficiencyLPer100Km || mockVehicleConfigs.lowFuel.consumption,
        tankCapacity: Number(selectedVehicle?.tankCapacityL) || mockVehicleConfigs.lowFuel.tankCapacity,
        currentFuel: selectedVehicle ? calculateCurrentFuel() : mockVehicleConfigs.lowFuel.currentFuel,
        radiusMeters: searchRadius,
      })
      try {
        const planJson = await getFuelPlan({
          geometry: displayedRoute.geometry,
          fuelType: selectedVehicle?.fuelType || mockVehicleConfigs.lowFuel.fuelType,
          consumption: selectedVehicle?.efficiencyLPer100Km || mockVehicleConfigs.lowFuel.consumption,
          tankCapacity: Number(selectedVehicle?.tankCapacityL) || mockVehicleConfigs.lowFuel.tankCapacity,
          currentFuel: selectedVehicle ? calculateCurrentFuel() : mockVehicleConfigs.lowFuel.currentFuel,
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

  // Debounced search using useRef for timeout
  const searchTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const searchLocationsDebounced = useCallback((query: string, isOrigin: boolean) => {
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // If query too short, clear suggestions
    if (query.length < 3) {
      if (isOrigin) {
        setOriginSuggestions([]);
        setShowOriginDropdown(false);
      } else {
        setDestinationSuggestions([]);
        setShowDestinationDropdown(false);
      }
      return;
    }

    // Set new timeout
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        if (isOrigin) {
          setIsSearchingOrigin(true);
        } else {
          setIsSearchingDestination(true);
        }

        const suggestions = await searchLocations(query);

        if (isOrigin) {
          setOriginSuggestions(suggestions || []);
          setShowOriginDropdown((suggestions || []).length > 0);
        } else {
          setDestinationSuggestions(suggestions || []);
          setShowDestinationDropdown((suggestions || []).length > 0);
        }
      } catch (error) {
        console.error('Geocoding error:', error);
      } finally {
        if (isOrigin) {
          setIsSearchingOrigin(false);
        } else {
          setIsSearchingDestination(false);
        }
      }
    }, 500);
  }, []);

  // Input change handlers
  const handleOriginChange = (text: string) => {
    setOriginText(text);
    searchLocationsDebounced(text, true);
  };

  const handleDestinationChange = (text: string) => {
    setDestinationText(text);
    searchLocationsDebounced(text, false);
  };

  // Selection handlers
  const selectOrigin = (suggestion: GeocodeResult) => {
    setOriginText(suggestion.display_name || `${suggestion.latitude}, ${suggestion.longitude}`);
    setShowOriginDropdown(false);
    setOriginSuggestions([]);
  };

  const selectDestination = (suggestion: GeocodeResult) => {
    setDestinationText(suggestion.display_name || `${suggestion.latitude}, ${suggestion.longitude}`);
    setShowDestinationDropdown(false);
    setDestinationSuggestions([]);
  };

  /**
   * Save search to history with route data
   */
  const saveSearchToHistory = async (origin: any, destination: any, routeData: any) => {
    // strict check: only save history if user is authenticated (using hook source of truth)
    if (!isAuthenticated || !selectedVehicle || !routeData) return;

    try {
      await searchHistoryService.addSearchHistory({
        origin: originText,
        destination: destinationText,
        originCoords: { latitude: origin.latitude, longitude: origin.longitude },
        destinationCoords: { latitude: destination.latitude, longitude: destination.longitude },
        vehicleId: selectedVehicle.id,
        vehicleName: `${selectedVehicle.engineType} ${selectedVehicle.model}`,
        distance: routeData.distance / 1000, // Convert meters to km
        duration: routeData.duration / 60, // Convert seconds to minutes
        fuelCost: 0, // TODO: Calculate actual fuel cost
        fuelLevel: fuelLevel,
      });
    } catch (error) {
      console.error('Failed to save search history:', error);
      // Don't show error to user, it's not critical
    }
  };

  /**
   * Handle using a search from history
   */
  const handleUseSearch = (item: SearchHistoryItem) => {
    setOriginText(item.origin);
    setDestinationText(item.destination);

    // Find and select the vehicle
    vehicleService.getVehicleById(item.vehicleId).then(vehicle => {
      if (vehicle) {
        setSelectedVehicle(vehicle);
      }
    });

    // Optionally auto-trigger route planning
    // findRoute() will be called when user clicks search
  };

  /**
   * Clear all route data and reset inputs
   */
  const clearRoute = () => {
    setOriginText('');
    setDestinationText('');
    setRoute([]);
    setDistance(0);
    setDuration(0);
    setSteps([]);
    setStations([]);
    setPlannedWaypoints([]);
    setPlanStops([]);
    setError('');
    setIsStepsPanelOpen(false);
    setIsFuelPanelOpen(false);
    setControlsVisible(true); // Restore controls when clearing
  };

  /**
   * Start auto-hide timer for controls
   */
  const startHideTimer = () => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
    }
    // Only auto-hide if route is active
    if (route.length > 0) {
      hideTimer.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3000); // Hide after 3 seconds
    }
  };

  /**
   * Show controls and restart hide timer
   */
  const showControls = () => {
    setControlsVisible(true);
    startHideTimer();
  };

  /**
   * Toggle controls visibility
   */
  const toggleControls = () => {
    if (controlsVisible) {
      setControlsVisible(false);
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    } else {
      showControls();
    }
  };

  // Guest mode banner (shown when not authenticated, route is planned, and not dismissed)
  const showGuestBanner = !isAuthenticated && route.length > 0 && !isGuestBannerDismissed;

  // Start hide timer when route is loaded (but not on initial mount)
  useEffect(() => {
    if (route.length > 0 && controlsVisible) {
      startHideTimer();
    }
    // Cleanup on unmount or when route is cleared
    return () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    };
  }, [route.length > 0]); // Only trigger when route existence changes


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

      {/* Vehicle Selector */}
      <VehicleSelector
        selectedVehicle={selectedVehicle}
        onSelectVehicle={setSelectedVehicle}
        style={styles.vehicleSelector}
      />

      {/* Fuel Level Selector - Show when vehicle is selected and controls visible */}
      {selectedVehicle && controlsVisible && (
        <View style={styles.fuelLevelContainer}>
          <Text style={styles.fuelLabel}>Current Fuel</Text>
          <View style={styles.fuelButtons}>
            {(['full', '3/4', '1/2', '1/4', 'empty'] as const).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.fuelButton,
                  fuelLevel === level && styles.fuelButtonActive
                ]}
                onPress={() => setFuelLevel(level)}
              >
                <Text style={[
                  styles.fuelButtonText,
                  fuelLevel === level && styles.fuelButtonTextActive
                ]}>
                  {level === 'full' ? 'Full' :
                    level === 'empty' ? 'Empty' : level.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.fuelHint}>
            ≈ {calculateCurrentFuel().toFixed(1)} L / {selectedVehicle.tankCapacityL || 50} L
          </Text>
        </View>
      )}

      {/* Fullscreen Toggle Button - Only show when route is active */}
      {route.length > 0 && (
        <TouchableOpacity
          style={styles.fullscreenToggle}
          onPress={toggleControls}
        >
          <Text style={styles.fullscreenToggleIcon}>
            {controlsVisible ? '⬆' : '⬇'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Controls - conditionally rendered based on visibility */}
      {controlsVisible && (
        <>

          {/* Clear Route Button - Only show when route is active */}
          {route.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearRoute}
            >
              <Text style={styles.clearButtonText}>✕ Clear Route</Text>
            </TouchableOpacity>
          )}

          {/* Origin Input with Autocomplete */}
          <View style={styles.originInputContainer}>
            <View style={styles.originInput}>
              <View style={styles.greenDot} />
              <TextInput
                placeholder="Origin"
                placeholderTextColor="#999"
                value={originText}
                onChangeText={handleOriginChange}
                onFocus={() => originSuggestions.length > 0 && setShowOriginDropdown(true)}
                style={styles.input}
              />
            </View>
            {showOriginDropdown && (
              <AutocompleteDropdown
                suggestions={originSuggestions}
                onSelect={selectOrigin}
                isLoading={isSearchingOrigin}
              />
            )}
          </View>

          {/* Destination Input with Autocomplete and Search Button */}
          <View style={styles.destinationInputContainer}>
            <View style={styles.destinationInput}>
              <View style={styles.redDot} />
              <TextInput
                placeholder="Destination"
                placeholderTextColor="#999"
                value={destinationText}
                onChangeText={handleDestinationChange}
                onFocus={() => destinationSuggestions.length > 0 && setShowDestinationDropdown(true)}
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
            {showDestinationDropdown && (
              <AutocompleteDropdown
                suggestions={destinationSuggestions}
                onSelect={selectDestination}
                isLoading={isSearchingDestination}
              />
            )}
          </View>

          {/* Inline Recent Searches - Only show when no active route */}
          {route.length === 0 && !loading && (
            <View style={styles.recentSearchesContainer}>
              <InlineRecentSearches onUseSearch={handleUseSearch} limit={3} />
            </View>
          )}

          {/* Guest Mode Banner */}
          {showGuestBanner && (
            <View style={styles.guestBanner}>
              <Text style={styles.guestBannerText}>
                💡 Sign in to save your trips and access history
              </Text>
              <TouchableOpacity
                style={styles.guestBannerButton}
                onPress={() => navigation.navigate('Authentication')}
              >
                <Text style={styles.guestBannerButtonText}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.guestBannerClose}
                onPress={() => setIsGuestBannerDismissed(true)}
              >
                <Text style={styles.guestBannerCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}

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
    backgroundColor: '#1a1a1a',
  },
  vehicleSelector: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    zIndex: 105,
    marginBottom: 12,
  },
  clearButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: 'rgba(244, 67, 54, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 106,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  fullscreenToggle: {
    position: 'absolute',
    top: 80,
    right: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.9)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 107,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  fullscreenToggleIcon: {
    fontSize: 20,
    color: '#fff',
  },
  originInputContainer: {
    position: 'absolute',
    top: 95,
    left: 20,
    right: 20,
    zIndex: 104,
  },
  destinationInputContainer: {
    position: 'absolute',
    top: 170,
    left: 20,
    right: 20,
    zIndex: 103,
  },
  recentSearchesContainer: {
    position: 'absolute',
    top: 330, // Pushed down to avoid fuel selector
    left: 20,
    right: 20,
    zIndex: 102,
    maxHeight: 300,
  },
  originInput: {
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
  },
  destinationInput: {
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
    top: 330, // Pushed down to align with search results start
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
  guestBanner: {
    position: 'absolute',
    top: 330, // Pushed down to match recent searches
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.95)',
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 98,
  },
  guestBannerText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    marginRight: 12,
  },
  guestBannerButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  guestBannerButtonText: {
    color: '#FF6B35',
    fontSize: 13,
    fontWeight: 'bold',
  },
  guestBannerClose: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  guestBannerCloseText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  fuelLevelContainer: {
    position: 'absolute',
    top: 240, // Moved up to sit below destination input (170 + 50 + 20)
    left: 20,
    right: 20,
    backgroundColor: 'rgba(50, 50, 50, 0.95)',
    borderRadius: 16,
    padding: 12,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  fuelLabel: {
    color: '#ccc',
    fontSize: 12,
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '600',
  },
  fuelButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 6,
  },
  fuelButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
  },
  fuelButtonActive: {
    borderColor: '#FF6B35',
    backgroundColor: 'rgba(255, 107, 53, 0.15)',
  },
  fuelButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#aaa',
  },
  fuelButtonTextActive: {
    color: '#FF6B35',
  },
  fuelHint: {
    fontSize: 11,
    color: '#888',
    textAlign: 'center',
  },
});
