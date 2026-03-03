import React, { useState, useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import colors from "../config/colors";

const API_URL = "https://world.openfoodfacts.org/cgi/search.pl";

function FoodItem({ item }) {
  const name = item.product_name || "Unknown product";
  const brand = item.brands || "";
  const calories = item.nutriments?.["energy-kcal_100g"]
    ? `${Math.round(item.nutriments["energy-kcal_100g"])} kcal / 100g`
    : null;
  const imageUri = item.image_thumb_url || item.image_url;

  return (
    <View style={styles.item}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.thumbnail} />
      ) : (
        <View style={[styles.thumbnail, styles.placeholderImage]}>
          <Text style={styles.placeholderText}>?</Text>
        </View>
      )}
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={2}>
          {name}
        </Text>
        {brand ? <Text style={styles.itemBrand}>{brand}</Text> : null}
        {calories ? <Text style={styles.itemCalories}>{calories}</Text> : null}
      </View>
    </View>
  );
}

function FoodSearchScreen() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState(null);

  const searchFood = useCallback(async () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const params = new URLSearchParams({
        search_terms: trimmed,
        json: "true",
        page_size: "20",
        fields: "product_name,brands,nutriments,image_thumb_url,image_url",
      });
      const response = await fetch(`${API_URL}?${params.toString()}`);
      if (!response.ok) throw new Error("Network response was not ok");
      const data = await response.json();
      setResults(data.products || []);
    } catch (err) {
      setError("Failed to fetch results. Please check your connection.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const renderEmpty = () => {
    if (loading) return null;
    if (!searched) {
      return (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.hintText}>Search for any food product</Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyIcon}>😕</Text>
        <Text style={styles.hintText}>No results found for "{query}"</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Food Search</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="e.g. apple, chicken, pasta..."
          placeholderTextColor={colors.grey6}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={searchFood}
          returnKeyType="search"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={searchFood}
          activeOpacity={0.8}
        >
          <Text style={styles.searchButtonText}>Search</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <ActivityIndicator
          style={styles.loader}
          size="large"
          color={colors.secondary}
        />
      )}

      <FlatList
        data={results}
        keyExtractor={(item, index) =>
          item.code || item.id || String(index)
        }
        renderItem={({ item }) => <FoodItem item={item} />}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={results.length === 0 && styles.emptyList}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  title: {
    color: colors.white,
    fontSize: 24,
    fontWeight: "bold",
  },
  searchRow: {
    flexDirection: "row",
    margin: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1.5,
    borderColor: colors.grey4,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.grey8,
    backgroundColor: colors.white,
  },
  searchButton: {
    backgroundColor: colors.secondary,
    borderRadius: 8,
    paddingHorizontal: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  searchButtonText: {
    color: colors.white,
    fontWeight: "bold",
    fontSize: 15,
  },
  loader: {
    marginTop: 24,
  },
  item: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: colors.grey3,
  },
  placeholderImage: {
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 24,
    color: colors.grey6,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 14,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.grey8,
    marginBottom: 2,
  },
  itemBrand: {
    fontSize: 13,
    color: colors.grey7,
    marginBottom: 2,
  },
  itemCalories: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: "500",
  },
  separator: {
    height: 1,
    backgroundColor: colors.grey4,
    marginLeft: 94,
  },
  centered: {
    alignItems: "center",
    paddingTop: 60,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  hintText: {
    fontSize: 16,
    color: colors.grey7,
    textAlign: "center",
  },
  errorText: {
    fontSize: 15,
    color: "red",
    textAlign: "center",
    paddingHorizontal: 24,
  },
});

export default FoodSearchScreen;
