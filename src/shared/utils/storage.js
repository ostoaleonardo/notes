import AsyncStorage from '@react-native-async-storage/async-storage'

export const storage = {
    setItem: async (key, value) => { await AsyncStorage.setItem(key, value) },
    getItem: (key) => AsyncStorage.getItem(key),
    removeItem: async (key) => { await AsyncStorage.removeItem(key) },
    getAllKeys: () => AsyncStorage.getAllKeys(),
    getMany: (keys) => AsyncStorage.getMany(keys),
    setMany: async (entries) => { await AsyncStorage.setMany(entries) }
}
