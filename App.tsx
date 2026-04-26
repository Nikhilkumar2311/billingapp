import { NavigationContainer } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { initDatabase } from "./src/db/database";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { useAuthStore } from "./src/store/authStore";
import { colors } from "./src/utils/theme";

export default function App() {
  const [ready, setReady] = useState(false);
  const loadAuth = useAuthStore((state) => state.load);

  useEffect(() => {
    const boot = async () => {
      await initDatabase();
      await loadAuth();
      setReady(true);
    };

    boot().catch((error) => {
      console.error("App boot failed", error);
    });
  }, [loadAuth]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  );
}
