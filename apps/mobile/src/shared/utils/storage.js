import AsyncStorage from '@react-native-async-storage/async-storage'

export const storage = {
    setItem: async (key, value) => { await AsyncStorage.setItem(key, value) },
    getItem: (key) => AsyncStorage.getItem(key),
    removeItem: async (key) => { await AsyncStorage.removeItem(key) },
    getAllKeys: () => AsyncStorage.getAllKeys(),
    multiGet: (keys) => AsyncStorage.multiGet(keys),
    multiSet: async (entries) => { await AsyncStorage.multiSet(entries) }
}
