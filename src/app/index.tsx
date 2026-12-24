import { View, Image } from 'react-native';
import React, { useEffect } from 'react';
import { router } from 'expo-router';

export default function Index() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/explore' as any);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View>

    
    <View style={{ flex: 1 }}>
      <Image
        source={require('../../assets/images/1.png')}
        style={{ width: '100%', height: '100%' }}
        resizeMode="cover"
      />
      
    </View>
    
    </View>
  );
}