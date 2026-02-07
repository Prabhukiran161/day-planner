export const useLocalStorage = () => {
  const get = (key) => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch (error) {
      console.error("Error reading from LocalStorage:", error);
    }
  };

  const set = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Error writting to LocalStorage:", error);
    }
  };

  const remove = (key, value) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error("Error writting to LocalStorage:", error);
    }
  };

  return { get, set, remove };
};
