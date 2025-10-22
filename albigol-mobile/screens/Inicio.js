// albigol-mobile/screens/Inicio.js
import React, { useEffect, useState, useLayoutEffect, useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { CarritoContext } from '../context/CarritoContext';

export default function Inicio({ navigation }) {
  const [camisetas, setCamisetas] = useState([]);
  const { carrito } = useContext(CarritoContext);

  useEffect(() => {
    fetch('http://192.168.1.36:3001/camisetas') // ⚡ tu backend
      .then(res => res.json())
      .then(data => setCamisetas(data))
      .catch(err => console.error('Error al cargar camisetas:', err));
  }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('DetalleCamiseta', { camiseta: item })}
    >
      <Image source={{ uri: item.imagen }} style={styles.imagen} />
      <View style={styles.info}>
        <Text style={styles.nombre}>{item.nombre}</Text>
        <Text style={styles.precio}>${item.precio}</Text>
      </View>
    </TouchableOpacity>
  );

  // 👇 Botones en el header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row' }}>
          {/* Botón Mis compras */}
          <TouchableOpacity onPress={() => navigation.navigate("Historial")}>
            <Text style={{ color: "green", marginRight: 15, fontWeight: "bold" }}>
              Mis compras
            </Text>
          </TouchableOpacity>

          {/* Botón Carrito */}
          <TouchableOpacity onPress={() => navigation.navigate('Carrito')}>
            <Text style={{ marginRight: 15, color: '#007bff', fontWeight: 'bold' }}>
              Carrito ({carrito.length})
            </Text>
          </TouchableOpacity>

          {/* Botón Mi Perfil */}
          <TouchableOpacity onPress={() => navigation.navigate("Perfil")}>
            <Text style={{ marginRight: 15, color: "#58a6ff", fontWeight: "bold" }}>
              Mi Perfil
            </Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, carrito]);

  return (
    <View style={styles.container}>
      <FlatList
        data={camisetas}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.lista}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0d1117',
    flex: 1,
  },
  lista: {
    padding: 16,
  },
  card: {
    backgroundColor: '#161b22',
    borderRadius: 10,
    marginBottom: 16,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
  },
  imagen: {
    width: 90,
    height: 90,
    resizeMode: 'cover',
  },
  info: {
    padding: 12,
    flex: 1,
  },
  nombre: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  precio: {
    color: '#c9d1d9',
    fontSize: 14,
    marginTop: 4,
  },
});
