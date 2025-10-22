// albigol-mobile/screens/DetalleCamiseta.js
import React, { useState, useContext } from 'react';
import { View, Text, Image, Button, Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { CarritoContext } from '../context/CarritoContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function DetalleCamiseta({ route, navigation }) {
  const { camiseta } = route.params; // viene desde Inicio
  const [talleSeleccionado, setTalleSeleccionado] = useState('');
  const { agregarAlCarrito } = useContext(CarritoContext);

  const onAgregar = async () => {
    if (!talleSeleccionado) {
      Alert.alert('Seleccioná un talle');
      return;
    }

    // 👇 Primero agregamos al carrito local
    agregarAlCarrito({ ...camiseta, talle: talleSeleccionado });

    try {
      // 👇 Después avisamos al backend
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(
        `http://192.168.1.36:3001/carrito/agregar/${camiseta._id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ talle: talleSeleccionado }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert("Error", data.mensaje || "No se pudo agregar al carrito");
        return;
      }

      Alert.alert('✅ Agregado al carrito', `${camiseta.nombre} (${talleSeleccionado})`);
    } catch (error) {
      console.error("Error al agregar al carrito:", error);
      Alert.alert("Error", "No se pudo conectar al servidor");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>{camiseta.nombre}</Text>
      <Image source={{ uri: camiseta.imagen }} style={styles.imagen} />
      <Text>Equipo: {camiseta.equipo}</Text>
      <Text>Precio: ${camiseta.precio}</Text>
      <Text>Stock: {camiseta.stock}</Text>

      <Text style={{ marginTop: 10 }}>Talle</Text>
      <View style={styles.select}>
        {camiseta.talles?.length ? (
          camiseta.talles.map((t, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setTalleSeleccionado(t)}
              style={[styles.talleBtn, talleSeleccionado === t && styles.talleSel]}
            >
              <Text>{t}</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text>No hay talles</Text>
        )}
      </View>

      <Button title="🛒 Agregar al carrito" onPress={onAgregar} />
      <Button title="⬅️ Volver" onPress={() => navigation.goBack()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  titulo: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  imagen: { width: '100%', height: 220, marginBottom: 8, borderRadius: 8 },
  select: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  talleBtn: { padding: 8, borderWidth: 1, borderRadius: 6, marginRight: 8 },
  talleSel: { backgroundColor: '#e6f2ff', borderColor: '#007bff' },
});
