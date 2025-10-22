import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Historial() {
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔹 Función para sacar fecha desde el ObjectId
  const getDateFromObjectId = (objectId) => {
    const timestamp = parseInt(objectId.substring(0, 8), 16) * 1000;
    return new Date(timestamp).toLocaleDateString();
  };

  useEffect(() => {
    const fetchHistorial = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) {
          Alert.alert("Error", "Debes iniciar sesión para ver tu historial");
          return;
        }

        const response = await fetch("http://192.168.1.36:3001/ordenes", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          Alert.alert("Error", data.mensaje || "No se pudo obtener el historial");
          return;
        }

        setOrdenes(data);
      } catch (error) {
        console.error("Error cargando historial:", error);
        Alert.alert("Error", "No se pudo conectar al servidor");
      } finally {
        setLoading(false);
      }
    };

    fetchHistorial();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  if (ordenes.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>No tienes compras todavía 🛒</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={ordenes}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => {
          const total = item.productos.reduce(
            (sum, p) => sum + (p.camiseta?.precio || 0) * p.cantidad,
            0
          );

          return (
            <View style={styles.card}>
              <Text style={styles.titulo}>Orden #{item._id}</Text>
              <Text style={styles.fecha}>
                Fecha: {getDateFromObjectId(item._id)}
              </Text>
              {item.productos.map((prod, i) => (
                <Text key={i} style={styles.producto}>
                  {prod.camiseta?.nombre} - Talle: {prod.talle} - Cant: {prod.cantidad}
                </Text>
              ))}
              <Text style={styles.total}>Total: ${total}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0d1117",
    padding: 16,
  },
  card: {
    backgroundColor: "#161b22",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  titulo: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  fecha: {
    color: "#aaa",
    fontSize: 12,
    marginBottom: 5,
  },
  producto: {
    color: "#c9d1d9",
    fontSize: 14,
  },
  total: {
    color: "#58a6ff",
    fontWeight: "bold",
    marginTop: 6,
  },
  empty: {
    color: "#fff",
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
  },
});
