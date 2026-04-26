import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../store/authStore";
import { BillingScreen } from "../screens/BillingScreen";
import { DashboardScreen } from "../screens/DashboardScreen";
import { HistoryScreen } from "../screens/HistoryScreen";
import { InventoryScreen } from "../screens/InventoryScreen";
import { PinLockScreen } from "../screens/PinLockScreen";
import { ReportsScreen } from "../screens/ReportsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { colors } from "../utils/theme";

export type TabParamList = {
  Dashboard: undefined;
  Inventory: undefined;
  Billing: undefined;
  Reports: undefined;
  History: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator<TabParamList>();

const tabIcons: Record<keyof TabParamList, keyof typeof Ionicons.glyphMap> = {
  Dashboard: "grid-outline",
  Inventory: "cube-outline",
  Billing: "calculator-outline",
  Reports: "bar-chart-outline",
  History: "receipt-outline",
  Settings: "settings-outline"
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text, fontWeight: "800" },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 7 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? tabIcons[route.name] : tabIcons[route.name]} size={size + 1} color={color} />
        )
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Inventory" component={InventoryScreen} />
      <Tab.Screen name="Billing" component={BillingScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const unlocked = useAuthStore((state) => state.unlocked);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {unlocked ? <Stack.Screen name="Main" component={MainTabs} /> : <Stack.Screen name="PinLock" component={PinLockScreen} />}
    </Stack.Navigator>
  );
}
