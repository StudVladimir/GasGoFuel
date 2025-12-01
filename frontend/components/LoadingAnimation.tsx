import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Image } from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
const LOADING_MESSAGES = [
  'Planning your route...',
  'Finding fuel stations...',
  'Calculating optimal stops...',
  'Checking fuel prices...',
  'Almost ready...',
];

export default function LoadingAnimation() {
  const carPosition = useRef(new Animated.Value(0)).current;
  const [currentMessage, setCurrentMessage] = useState(0);

  useEffect(() => {
    // Animate car moving across screen
    Animated.loop(
      Animated.sequence([
        Animated.timing(carPosition, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(carPosition, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Rotate messages
    const messageInterval = setInterval(() => {
      setCurrentMessage((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2000);

    return () => clearInterval(messageInterval);
  }, []);

  const translateX = carPosition.interpolate({
    inputRange: [0, 1],
    outputRange: [-50, SCREEN_WIDTH - 50],
  });

  return (
    <View style={styles.container}>
      <View style={styles.overlay}>
        <View style={styles.loadingBox}>
          <Text style={styles.title}>Loading Route</Text>
          
          {/* Road with dashed line */}
          <View style={styles.roadContainer}>
            <View style={styles.road}>
              <View style={styles.dashedLine}>
                {[...Array(10)].map((_, i) => (
                  <View key={i} style={styles.dash} />
                ))}
              </View>
            </View>
            
            {/* Animated Car */}
            <Animated.View
              style={[
                styles.carContainer,
                { transform: [{ translateX }] },
              ]}
            >
              <Image
                source={require('../assets/car_loadin.png')}
                style={styles.carImage}
              />
            </Animated.View>
          </View>

          {/* Loading Message */}
          <Text style={styles.message}>{LOADING_MESSAGES[currentMessage]}</Text>

          {/* Progress Dots */}
          <View style={styles.dotsContainer}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  currentMessage % 3 === i && styles.dotActive,
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: 'rgba(50, 50, 50, 0.95)',
    borderRadius: 20,
    padding: 30,
    width: SCREEN_WIDTH * 0.85,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 30,
  },
  roadContainer: {
    width: '100%',
    height: 80,
    justifyContent: 'center',
    marginBottom: 20,
    overflow: 'hidden'
  },
  road: {
    width: '100%',
    height: 60,
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#444',
  },
  dashedLine: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: '100%',
  },
  dash: {
    width: 20,
    height: 3,
    backgroundColor: '#FFD700',
    borderRadius: 2,
  },
  carContainer: {
    position: 'absolute',
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carImage: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },
  message: {
    fontSize: 16,
    color: '#bbb',
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#444',
  },
  dotActive: {
    backgroundColor: '#FF6B35',
  },
});
