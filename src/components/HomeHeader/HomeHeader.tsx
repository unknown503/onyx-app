import { type ComponentRef, useRef } from "react";
import { Animated, Text, TextInput, View } from "react-native";

import { colors } from "@/utils/theme";
import { Touchable } from "@/components/Touchable/Touchable";
import { CopyCheck, Menu, Search, X } from "@/components/icons";
import { styles } from "./styles";
import { Backspace } from "../icons/Backspace";

const KICKER_HEIGHT = 16;

export type HomeHeaderProps = {
  heading: string;
  kicker: Animated.Value;
  searchOpen: boolean;
  query: string;
  selectMode: boolean;
  onToggleSelect: () => void;
  onMenu: () => void;
  onToggleSearch: () => void;
  onQueryChange: (query: string) => void;
};

export function HomeHeader({
  heading,
  kicker,
  searchOpen,
  query,
  selectMode,
  onToggleSelect,
  onMenu,
  onToggleSearch,
  onQueryChange,
}: HomeHeaderProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <>
      <View style={styles.header}>
        <Touchable
          style={styles.menu}
          onPress={onMenu}
          accessibilityLabel="Open menu"
        >
          <Menu size={22} color={colors.text} />
        </Touchable>
        <View style={styles.headingWrap}>
          <Animated.View
            style={{
              opacity: kicker.interpolate({
                inputRange: [0, 0.6, 1],
                outputRange: [0, 0, 1],
              }),
              height: kicker.interpolate({
                inputRange: [0, 1],
                outputRange: [0, KICKER_HEIGHT],
              }),
              overflow: "hidden",
            }}
          >
            <Text style={styles.kicker}>Onyx</Text>
          </Animated.View>
          <Text style={styles.heading} numberOfLines={1}>
            {heading}
          </Text>
        </View>
        <Touchable
          style={[styles.searchToggle, selectMode && styles.toggleOn]}
          onPress={onToggleSelect}
          accessibilityLabel={selectMode ? "Cancel selection" : "Select notes"}
        >
          <CopyCheck
            size={22}
            color={selectMode ? colors.onFilled : colors.text}
          />
        </Touchable>
        <Touchable
          style={styles.searchToggle}
          onPress={onToggleSearch}
          accessibilityLabel={searchOpen ? "Close search" : "Search notes"}
        >
          {searchOpen ? (
            <X size={22} color={colors.text} />
          ) : (
            <Search size={22} color={colors.text} />
          )}
        </Touchable>
      </View>

      {searchOpen ? (
        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <TextInput
              ref={inputRef}
              autoFocus
              value={query}
              onChangeText={onQueryChange}
              placeholder={`Search ${heading.toLowerCase()}`}
              placeholderTextColor={colors.textFaint}
              style={styles.search}
              autoCorrect={false}
              returnKeyType="search"
            />
            {!!query.length ? (
              <Touchable
                style={styles.clearButton}
                accessibilityLabel="Clear search"
                onPress={() => {
                  onQueryChange("");
                  inputRef.current?.focus();
                }}
              >
                <Backspace size={20} />
              </Touchable>
            ) : null}
          </View>
        </View>
      ) : null}
    </>
  );
}
