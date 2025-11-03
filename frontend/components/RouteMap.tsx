import React, { useRef, useEffect } from 'react';
import { View, Text, Dimensions, ActivityIndicator } from 'react-native';
import MapView, { Polyline, Marker } from 'react-native-maps';

interface RouteMapProps {
  route: Array<{ latitude: number; longitude: number }>;
  distance: number;
  duration: number;
  loading: boolean;
  error: string;
  stations?: Array<{ latitude: number; longitude: number; name?: string }>;
  plannedWaypoints?: Array<{ latitude: number; longitude: number; name?: string }>;
}

export default function RouteMap({ route, distance, duration, loading, error, stations, plannedWaypoints }: RouteMapProps) {
  const mapRef = useRef<MapView | null>(null as any);

  useEffect(() => {
    // Fit map to route and stations when they change
    try {
      const coords: Array<{ latitude: number; longitude: number }> = [];
      if (route && route.length) coords.push(...route);
      const markers = (plannedWaypoints && plannedWaypoints.length) ? plannedWaypoints : stations;
      if (markers && Array.isArray(markers) && markers.length) {
        markers.forEach((s: any) => {
          if (typeof s.latitude === 'number' && typeof s.longitude === 'number') coords.push({ latitude: s.latitude, longitude: s.longitude });
        });
      }
      if (coords.length && mapRef.current && mapRef.current.fitToCoordinates) {
        mapRef.current.fitToCoordinates(coords, {
          edgePadding: { top: 80, right: 80, bottom: 200, left: 80 },
          animated: true,
        });
      }
    } catch (e) {
      // ignore
    }
  }, [route, stations, plannedWaypoints]);

  const markers = (plannedWaypoints && plannedWaypoints.length > 0) ? plannedWaypoints : (stations || []);

  return (
    <View style={{flex: 1}}>
      {loading && <ActivityIndicator size="large" style={{marginTop: 40}} />}
      {error ? (
        <Text style={{color: 'red', textAlign: 'center', marginTop: 40}}>{error}</Text>
      ) : (
        <>
          <MapView
            ref={mapRef}
            style={{width: Dimensions.get('window').width, height: Dimensions.get('window').height}}
            initialRegion={{
              latitude: route.length ? route[0].latitude : 60.9794,
              longitude: route.length ? route[0].longitude : 27.5667,
              latitudeDelta: 2,
              longitudeDelta: 2,
            }}>
            {route.length > 0 && (
              <>
                <Polyline
                  coordinates={route}
                  strokeColor="#000"
                  strokeWidth={6}
                />
                <Marker coordinate={route[0]} title="Старт" />
                <Marker coordinate={route[route.length - 1]} title="Финиш" />
              </>
            )}
      {markers.length > 0 && markers.map((s, idx) => (
        <Marker key={`station-${idx}`} coordinate={{ latitude: s.latitude, longitude: s.longitude }} title={s.name || `Station ${idx + 1}`} pinColor={(plannedWaypoints && plannedWaypoints.length > 0) ? 'orange' : 'green'} />
      ))}
          </MapView>
          {route.length > 0 && (
            <View style={{
              position: 'absolute',
              top: 40,
              left: 0,
              right: 0,
              alignItems: 'center',
              backgroundColor: 'rgba(255,255,255,0.8)',
              padding: 10,
              borderRadius: 8,
              marginHorizontal: 20,
            }}>
              <Text>Route length: {(distance / 1000).toFixed(1)} km</Text>
              <Text>Travel time: {(duration / 60).toFixed(0)} min</Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}
