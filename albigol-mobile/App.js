import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Inicio from './screens/Inicio';
import DetalleCamiseta from './screens/DetalleCamiseta';
import Carrito from './screens/Carrito';
import { CarritoProvider } from './context/CarritoContext';
import Login from './screens/Login';
import Registro from './screens/Registro';
import Historial from "./screens/Historial";
import Perfil from "./screens/Perfil";
import EditarPerfil from "./screens/EditarPerfil";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <CarritoProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Login">
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="Registro" component={Registro} />
          <Stack.Screen
            name="Inicio"
            component={Inicio}
            options={{ title: 'Tienda de Camisetas' }}
          />
          <Stack.Screen name="Historial" component={Historial} />
          <Stack.Screen name="Perfil" component={Perfil} />
          <Stack.Screen name="EditarPerfil" component={EditarPerfil} />
          <Stack.Screen
            name="DetalleCamiseta"
            component={DetalleCamiseta}
            options={{ title: 'Detalle de Camiseta' }}
          />
          <Stack.Screen
            name="Carrito"
            component={Carrito}
            options={{ title: 'Tu Carrito' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </CarritoProvider>
  );
}