import SwiftUI
import CoreLocation

struct SavedRoutesView: View {
    @Environment(\.presentationMode) var presentationMode
    @State private var savedRoutes: [RouteModel] = []
    
    var onSelectRoute: ((CLLocationCoordinate2D) -> Void)?
    
    var body: some View {
        NavigationView {
            ZStack {
                Color("Background") // Native dark mode support 
                    .ignoresSafeArea()
                    .opacity(0.0) // Fallback default background
                
                if savedRoutes.isEmpty {
                    VStack(spacing: 20) {
                        Image(systemName: "bookmark.slash")
                            .font(.system(size: 60))
                            .foregroundColor(.secondary)
                        Text("No saved destinations yet.")
                            .font(.headline)
                            .foregroundColor(.secondary)
                    }
                } else {
                    ScrollView {
                        LazyVStack(spacing: 16) {
                            ForEach(savedRoutes) { route in
                                RouteCardView(route: route) {
                                    onSelectRoute?(route.coordinate)
                                    presentationMode.wrappedValue.dismiss()
                                }
                                .contextMenu {
                                    Button(role: .destructive) {
                                        withAnimation {
                                            deleteRoute(route)
                                        }
                                    } label: {
                                        Label("Delete Route", systemImage: "trash")
                                    }
                                }
                            }
                        }
                        .padding()
                    }
                }
            }
            .navigationTitle("Favorite Routes")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button(action: {
                        presentationMode.wrappedValue.dismiss()
                    }) {
                        Image(systemName: "xmark.circle.fill")
                            .foregroundColor(.gray)
                            .font(.title3)
                    }
                }
            }
            .onAppear(perform: loadSavedRoutes)
        }
    }
    
    // MARK: - Local Persistence Engine
    private func loadSavedRoutes() {
        if let data = UserDefaults.standard.data(forKey: "savedRoutes"),
           let decoded = try? JSONDecoder().decode([RouteModel].self, from: data) {
            self.savedRoutes = decoded.sorted(by: { $0.createdDate > $1.createdDate })
        }
    }
    
    private func deleteRoute(_ route: RouteModel) {
        savedRoutes.removeAll(where: { $0.id == route.id })
        if let encoded = try? JSONEncoder().encode(savedRoutes) {
            UserDefaults.standard.set(encoded, forKey: "savedRoutes")
        }
    }
}

struct RouteCardView: View {
    let route: RouteModel
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 20) {
                ZStack {
                    Circle()
                        .fill(Color.blue.opacity(0.15))
                        .frame(width: 50, height: 50)
                    
                    Image(systemName: "map.fill")
                        .foregroundColor(.blue)
                        .font(.title3)
                }
                
                VStack(alignment: .leading, spacing: 6) {
                    Text(route.name)
                        .font(.headline)
                        .foregroundColor(.primary)
                    
                    HStack(spacing: 12) {
                        HStack(spacing: 4) {
                            Image(systemName: "car.fill")
                                .foregroundColor(.secondary)
                            Text("\(String(format: "%.1f", route.distance / 1000)) km")
                                .font(.subheadline)
                                .foregroundColor(.secondary)
                        }
                        
                        HStack(spacing: 4) {
                            Image(systemName: "clock.fill")
                                .foregroundColor(.secondary)
                            Text(formatTime(time: route.estimatedTime))
                                .font(.subheadline)
                                .foregroundColor(.secondary)
                        }
                    }
                }
                Spacer()
                
                Image(systemName: "chevron.right")
                    .foregroundColor(.gray.opacity(0.5))
            }
            .padding()
            .background(Color(.secondarySystemGroupedBackground))
            .cornerRadius(16)
            .shadow(color: Color.black.opacity(0.05), radius: 5, x: 0, y: 2)
        }
        .buttonStyle(PlainButtonStyle())
    }
    
    private func formatTime(time: TimeInterval) -> String {
        let formatter = DateComponentsFormatter()
        formatter.allowedUnits = [.hour, .minute]
        formatter.unitsStyle = .abbreviated
        return formatter.string(from: time) ?? ""
    }
}
