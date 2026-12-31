import { createElement, type ReactNode } from "react";

const view = (name: string) => (props: { children?: ReactNode }) => createElement(name, props);

export const ActivityIndicator = view("ActivityIndicator");
export const Modal = view("Modal");
export const Pressable = view("Pressable");
export const SafeAreaView = view("SafeAreaView");
export const Text = view("Text");
export const View = view("View");
export const WebView = view("WebView");
export const StyleSheet = { create: <T,>(styles: T) => styles, absoluteFill: {} };
