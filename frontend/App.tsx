import React, { useEffect, useState } from 'react';
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { AuthScreen, HomeScreen } from './pages';
import { RootStackParamList } from './utils/types.';
import { View, Text, SafeAreaView, TextInput, Button, ActivityIndicator, StyleSheet, Switch, ScrollView } from 'react-native';
import StepsList from './components/StepsList';
import RouteMap from './components/RouteMap';
import { startTokenRefresh } from './services/tokenRefresh';

export default function App() {
  const [route, setRoute] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);
  const [originText, setOriginText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [steps, setSteps] = useState<any[]>([]);
  const [showSteps, setShowSteps] = useState(true);
  const [stations, setStations] = useState<any[]>([]);
  const [plannedWaypoints, setPlannedWaypoints] = useState<any[]>([]);
  const [planStops, setPlanStops] = useState<any[]>([]);

  const baseURL = process.env.baseUrl || 'http://172.20.10.14:3000';

  // Initial state: nothing loaded. User will input addresses and press "Find route".
  // setLoading default to false so UI won't show spinner until user requests.
  if (loading === true && route.length === 0 && !originText && !destinationText) {
    // keep loading false initially
    setLoading(false);
  }

  useEffect(() => {
    startTokenRefresh();
  }, []);

  async function findRoute() {
    setError('');
    setLoading(true);
    try {
      // Geocode origin
      const oRes = await fetch(`${baseURL}/api/geocode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: originText }),
      });
      const oJson = await oRes.json();
      if (!oRes.ok) throw new Error(oJson.error || 'Origin geocode failed');

      // Geocode destination
      const dRes = await fetch(`${baseURL}/api/geocode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: destinationText }),
      });
      const dJson = await dRes.json();
      if (!dRes.ok) throw new Error(dJson.error || 'Destination geocode failed');

      // Call existing directions endpoint with coordinates
      const dirRes = await fetch(`${baseURL}/api/directions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: { latitude: oJson.latitude, longitude: oJson.longitude },
          destination: { latitude: dJson.latitude, longitude: dJson.longitude },
          waypoints: [],
        }),
      });
      const dirJson = await dirRes.json();
      if (!dirRes.ok) throw new Error(dirJson.error || 'Directions request failed');

      if (dirJson.routes && dirJson.routes[0]) {
        const points = dirJson.routes[0].geometry.coordinates.map((pair: any) => ({
          latitude: pair[1],
          longitude: pair[0],
        }));
        setRoute(points);
        setDistance(dirJson.routes[0].distance);
        setDuration(dirJson.routes[0].duration);

        // Extract steps from legs (OSRM returns legs[].steps[] when steps=true)
        const extracted: any[] = [];
        if (dirJson.routes[0].legs && Array.isArray(dirJson.routes[0].legs)) {
          dirJson.routes[0].legs.forEach((leg: any, legIndex: number) => {
            if (leg.steps && Array.isArray(leg.steps)) {
              leg.steps.forEach((s: any, idx: number) => {
                // Create a small normalized object for UI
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
        setSteps(extracted);

        // Fetch stations along the route
        let fetchedStations: any[] = [];
        try {
          const stRes = await fetch(`${baseURL}/api/stations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ geometry: dirJson.routes[0].geometry, radiusMeters: 300 }),
          });
          const stJson = await stRes.json();
          if (stRes.ok && stJson.stations) {
            console.log('[stations] fetched', stJson.stations.length);
            fetchedStations = stJson.stations;
            setStations(stJson.stations);
          }
        } catch (e) {
          // ignore stations error for now
          console.warn('Stations fetch failed', e);
        }

        // Now request plan (cheapest refuel strategy) with default vehicle params
        try {
          const planRes = await fetch(`${baseURL}/api/plan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              geometry: dirJson.routes[0].geometry,
              stations: fetchedStations.length ? fetchedStations : undefined,
              fuelType: '95',
              consumption: 7.0,
              tankCapacity: 50,
              currentFuel: 10,
              radiusMeters: 300,
            }),
          });
          const planJson = await planRes.json();
          if (planRes.ok && planJson.waypoints) {
            // store plan stops and waypoints
            setPlannedWaypoints(planJson.waypoints || []);
            setPlanStops(planJson.planStops || []);
            // if plan suggests waypoints, request directions again including waypoints
            if (planJson.waypoints.length > 0) {
              const dirWithWp = await fetch(`${baseURL}/api/directions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  origin: { latitude: oJson.latitude, longitude: oJson.longitude },
                  destination: { latitude: dJson.latitude, longitude: dJson.longitude },
                  waypoints: planJson.waypoints.map((w: any) => ({ latitude: w.latitude, longitude: w.longitude })),
                }),
              });
              const dirWpJson = await dirWithWp.json();
              if (dirWithWp.ok && dirWpJson.routes && dirWpJson.routes[0]) {
                const points2 = dirWpJson.routes[0].geometry.coordinates.map((pair: any) => ({ latitude: pair[1], longitude: pair[0] }));
                setRoute(points2);
                setDistance(dirWpJson.routes[0].distance);
                setDuration(dirWpJson.routes[0].duration);
              }
            }
          }
        } catch (e) {
          console.warn('Plan fetch failed', e);
        }
      } else {
        setError('Route not found');
      }
    } catch (err: any) {
      setError(err?.message || 'Route loading error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: '#fff'}}>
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

        <Button title="Find route" onPress={findRoute} disabled={loading || !originText || !destinationText} />

        {loading && <ActivityIndicator style={{marginTop: 10}} />}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={{flex: 1, width: '100%'}}>
          <RouteMap
            route={route}
            distance={distance}
            duration={duration}
            loading={loading}
            error={error}
            stations={stations}
            plannedWaypoints={plannedWaypoints}
          />

          <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 8, width: '100%', justifyContent: 'flex-start'}}>
            <Text style={{marginRight: 8}}>Show steps</Text>
            <Switch value={showSteps} onValueChange={setShowSteps} />
          </View>

          {showSteps && <StepsList steps={steps} onStepPress={(s) => { /* placeholder for centering map */ }} />}
          <View style={{marginTop: 8}}>
            <Text style={{fontWeight: 'bold'}}>Planned stops: {planStops.length}</Text>
            <ScrollView style={{maxHeight: 120}}>
              {planStops.map((st, idx) => {
                // try to find station name from stations list
                const found = stations.find(s => s.id === st.stationId) as any;
                return (
                  <View key={`plan-${idx}`} style={{paddingVertical: 4}}>
                    <Text>{found?.name || `Stop ${idx + 1}`} — buy {st.buyLiters?.toFixed(2)} L — cost {st.cost?.toFixed(2)}</Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', padding: 12 },
  title: { textAlign: 'center', marginTop: 20, fontSize: 20, fontWeight: 'bold' },
  input: { width: '100%', borderColor: '#ccc', borderWidth: 1, borderRadius: 6, padding: 8, marginTop: 12 },
  error: { color: 'red', marginTop: 8 },
});