import React, { useRef, useEffect, useState } from 'react';
import { View, Text, Dimensions, ActivityIndicator, Platform, TouchableOpacity, StyleSheet } from 'react-native';
import MapView, { Polyline, Marker, MapType } from 'react-native-maps';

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
  const [mapType, setMapType] = useState<MapType>('terrain');

  const mapTypes: MapType[] = ['terrain', 'satellite', 'hybrid'];
  const mapTypeLabels: { [key: string]: string } = {
    satellite: '🛰️',
    hybrid: '🌍',
    terrain: '⛰️',
  };

  const cycleMapType = () => {
    const currentIndex = mapTypes.indexOf(mapType);
    const nextIndex = (currentIndex + 1) % mapTypes.length;
    setMapType(mapTypes[nextIndex]);
  };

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
            mapType={mapType}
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

          {/* Map Type Switcher Button - Only on iOS */}
          {Platform.OS === 'ios' && (
            <TouchableOpacity style={styles.mapTypeSwitcher} onPress={cycleMapType}>
              <Text style={styles.mapTypeIcon}>{mapTypeLabels[mapType]}</Text>
              <Text style={styles.mapTypeText}>{mapType}</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mapTypeSwitcher: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    backgroundColor: 'rgba(50, 50, 50, 0.9)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mapTypeIcon: {
    fontSize: 20,
  },
  mapTypeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
