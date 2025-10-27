import React, { useState } from 'react';
import { View, Text, SafeAreaView, TextInput, Button, ActivityIndicator, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import RouteMap from './components/RouteMap';

export default function App() {
  const [route, setRoute] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);
  const [originText, setOriginText] = useState('');
  const [destinationText, setDestinationText] = useState('');
  const [steps, setSteps] = useState<any[]>([]);

  const baseURL = process.env.baseUrl || 'http://localhost:3000';

  // Initial state: nothing loaded. User will input addresses and press "Find route".
  // setLoading default to false so UI won't show spinner until user requests.
  if (loading === true && route.length === 0 && !originText && !destinationText) {
    // keep loading false initially
    setLoading(false);
  }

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
          />

          {/* Simple turn-by-turn list */}
          <View style={{height: 200, marginTop: 8}}>
            <Text style={{fontWeight: 'bold', marginBottom: 6}}>Steps</Text>
            <ScrollView>
              {steps.length === 0 ? (
                <Text style={{color: '#666'}}>No steps available</Text>
              ) : (
                steps.map((s, i) => (
                  <TouchableOpacity key={`${s.legIndex}-${s.stepIndex}`} style={{paddingVertical: 6}}>
                    <Text>{`${i + 1}. ${formatStep(s)}`}</Text>
                    <Text style={{color: '#666', fontSize: 12}}>{`${Math.round(s.distance)} m · ${Math.round(s.duration)} s`}</Text>
                  </TouchableOpacity>
                ))
              )}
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

function formatStep(s: any) {
  // Build a readable instruction from OSRM step. OSRM doesn't provide a single "instruction" string,
  // so we compose one from maneuver and name.
  const m = s.maneuver || {};
  const type = m.type || '';
  const modifier = m.modifier ? ` ${m.modifier}` : '';
  const name = s.name ? ` onto ${s.name}` : '';

  // Examples: "turn slight_left onto Main St" or "depart onto Highway 1"
  return `${type}${modifier}${name}`.trim();
}