import React, { useEffect, useState } from 'react';
import { View, Text, SafeAreaView } from 'react-native';
import RouteMap from './components/RouteMap';

export default function App() {
  const [route, setRoute] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [distance, setDistance] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    fetch('http://192.168.0.11:3000/api/directions', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        origin: {latitude: 60.9794, longitude: 27.5667},
        destination: {latitude: 60.1699, longitude: 24.9384},
        waypoints: [],
      }),
    })
      .then(res => res.json())
      .then(data => {
        if (data.routes && data.routes[0]) {
          const points = data.routes[0].geometry.coordinates.map(([lon, lat]) => ({
            latitude: lat,
            longitude: lon,
          }));
          setRoute(points);
          setDistance(data.routes[0].distance);
          setDuration(data.routes[0].duration);
        } else {
          setError('Route not found');
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Route loading error');
        setLoading(false);
      });
  }, []);

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: '#fff'}}>
      <View style={{flex: 1}}>
        <Text style={{textAlign: 'center', marginTop: 20, fontSize: 20, fontWeight: 'bold'}}>Test route: Mikkeli → Helsinki</Text>
        <RouteMap
          route={route}
          distance={distance}
          duration={duration}
          loading={loading}
          error={error}
        />
      </View>
    </SafeAreaView>
  );
}