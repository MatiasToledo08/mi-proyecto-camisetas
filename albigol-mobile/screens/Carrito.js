// albigol-mobile/screens/Carrito.js
import React, { useContext } from "react";
import { View, Text, FlatList, Button, Alert } from "react-native";
import { CarritoContext } from "../context/CarritoContext";
import AsyncStorage from '@react-native-async-storage/async-storage';

const Carrito = () => {
  const { carrito, eliminarDelCarrito, vaciarCarrito } = useContext(CarritoContext);

  const total = carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);

  const finalizarCompra = async () => {
  try {
    const token = await AsyncStorage.getItem("token");
    const response = await fetch("http://192.168.1.36:3001/comprar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ carrito }),  // 🔥 cambio clave items → carrito
    });

    const data = await response.json();

    if (!response.ok) {
      Alert.alert("Error", data.mensaje || "No se pudo finalizar la compra");
      return;
    }

    Alert.alert("Éxito", "Compra finalizada correctamente ✅");
    vaciarCarrito();
  } catch (error) {
    console.error("Error al finalizar compra:", error);
    Alert.alert("Error", "No se pudo conectar al servidor");
  }
};


  return (
    <View style={{ flex: 1, padding: 20 }}>
      <FlatList
        data={carrito}
        keyExtractor={(item) => item._id + item.talle}
        renderItem={({ item }) => (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 10,
              padding: 10,
              backgroundColor: "#f5f5f5",
              borderRadius: 10,
            }}
          >
            <View>
              <Text>{item.nombre}</Text>
              <Text>Talle: {item.talle}</Text>
              <Text>Precio: ${item.precio}</Text>
              <Text>Cantidad: {item.cantidad}</Text>
            </View>
            <Button
              title="Eliminar"
              color="red"
              onPress={() => eliminarDelCarrito(item._id, item.talle)}
            />
          </View>
        )}
      />
      <Text style={{ fontSize: 18, fontWeight: "bold", marginVertical: 10 }}>
        Total: ${total}
      </Text>
      <Button title="Finalizar compra" onPress={finalizarCompra} />
    </View>
  );
};

export default Carrito;
