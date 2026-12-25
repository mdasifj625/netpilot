import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { AlertTriangle, RefreshCw } from "lucide-react-native";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || "Unexpected rendering error." };
  }

  componentDidCatch(error: Error) {
    console.error("NetPilot ErrorBoundary caught:", error);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View className="flex-1 bg-slate-950 items-center justify-center px-6">
          <View className="bg-slate-900 border border-rose-500/30 rounded-3xl p-6 w-full max-w-sm items-center">
            <View className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 mb-4">
              <AlertTriangle size={28} color="#f43f5e" />
            </View>
            <Text className="text-slate-100 font-black text-lg mb-2">Something went wrong</Text>
            <Text className="text-slate-400 text-xs text-center leading-relaxed mb-5">{this.state.message}</Text>
            <TouchableOpacity
              onPress={this.handleReset}
              className="flex-row items-center gap-2 bg-sky-500 active:bg-sky-600 px-6 py-3 rounded-xl"
            >
              <RefreshCw size={14} color="#ffffff" />
              <Text className="text-white font-bold text-xs uppercase tracking-wider">Reload Screen</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}
