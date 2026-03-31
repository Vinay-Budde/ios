import SwiftUI
import MapKit
import CoreLocation

struct HomeView: View {
    @StateObject private var locationVM = LocationViewModel()
    
    @State private var region = MKCoordinateRegion(
        center: CLLocationCoordinate2D(latitude: 37.7749, longitude: -122.4194),
        span: MKCoordinateSpan(latitudeDelta: 0.05, longitudeDelta: 0.05)
    )
    
    @State private var searchQuery: String = ""
    @State private var destinationCoordinate: CLLocationCoordinate2D?
    @State private var route: MKRoute?
    @State private var isCalculatingRoute = false
    @State private var showingSavedRoutes = false
    @State private var showSaveAlert = false
    @State private var newRouteName = ""
    
    // Focus state for dismissing keyboard elegantly
    @FocusState private var isSearchFocused: Bool
    
    var body: some View {
        NavigationView {
            ZStack(alignment: .top) {
                MapView(region: $region, destinationCoordinate: destinationCoordinate, route: route)
                    .ignoresSafeArea()
                    .onTapGesture {
                        isSearchFocused = false
                    }
                
                VStack(spacing: 0) {
                    searchBar
                        .padding(.horizontal)
                        .padding(.top, 10)
                    
                    if locationVM.isLocationDenied {
                        locationDeniedWarning
                            .padding(.horizontal)
                            .padding(.top, 10)
                            .transition(.opacity.combined(with: .scale))
                    }
                    
                    if isCalculatingRoute {
                        ProgressView()
                            .padding()
                            .background(Material.ultraThinMaterial)
                            .clipShape(Circle())
                            .padding(.top, 20)
                            .shadow(color: Color.black.opacity(0.1), radius: 5, x: 0, y: 2)
                    }
                    
                    Spacer()
                    
                    if let route = route {
                        routeInfoCard(route: route)
                            .transition(.move(edge: .bottom).combined(with: .opacity))
                            .animation(.spring(response: 0.4, dampingFraction: 0.8), value: route.distance)
                            .padding(.bottom, 20)
                    }
                }
            }
            .navigationTitle("Smart Commute")
            .navigationBarHidden(true)
            .onReceive(locationVM.$userLocation) { location in
                if let location = location, destinationCoordinate == nil {
                    withAnimation {
                        region = MKCoordinateRegion(center: location, span: MKCoordinateSpan(latitudeDelta: 0.05, longitudeDelta: 0.05))
                    }
                }
            }
            .sheet(isPresented: $showingSavedRoutes) {
                SavedRoutesView(onSelectRoute: { coordinate in
                    calculateRouteTo(coordinate: coordinate)
                })
            }
            .alert("Save Favorite Route", isPresented: $showSaveAlert) {
                TextField("Destination Name (e.g., Office)", text: $newRouteName)
                Button("Save", action: saveCurrentRoute)
                Button("Cancel", role: .cancel) { newRouteName = "" }
            } message: {
                Text("Enter a custom name to quickly access this destination later.")
            }
        }
    }
    
    // MARK: - Subviews UI
    private var searchBar: some View {
        HStack(spacing: 12) {
            Image(systemName: "magnifyingglass")
                .foregroundColor(.secondary)
            
            TextField("Where to?", text: $searchQuery)
                .focused($isSearchFocused)
                .submitLabel(.search)
                .onSubmit {
                    performSearch()
                }
            
            if !searchQuery.isEmpty {
                Button(action: {
                    withAnimation {
                        searchQuery = ""
                        clearRoute()
                    }
                }) {
                    Image(systemName: "xmark.circle.fill")
                        .foregroundColor(.secondary)
                }
            }
            
            Divider()
                .frame(height: 20)
            
            Button(action: {
                isSearchFocused = false
                showingSavedRoutes = true
            }) {
                Image(systemName: "bookmark.fill")
                    .foregroundColor(.blue)
                    .font(.title3)
            }
        }
        .padding()
        .background(Material.ultraThinMaterial)
        .cornerRadius(16)
        .shadow(color: Color.black.opacity(0.15), radius: 10, x: 0, y: 5)
    }
    
    private var locationDeniedWarning: some View {
        HStack {
            Image(systemName: "exclamationmark.triangle.fill")
                .foregroundColor(.orange)
            Text("Location access is denied. Please enable it in Settings for precise routing.")
                .font(.footnote)
                .foregroundColor(.primary)
        }
        .padding()
        .background(Material.ultraThinMaterial)
        .cornerRadius(12)
        .shadow(color: Color.black.opacity(0.1), radius: 5, x: 0, y: 3)
    }
    
    private func routeInfoCard(route: MKRoute) -> some View {
        VStack(spacing: 16) {
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Travel Time")
                        .font(.subheadline)
                        .foregroundColor(.secondary)
                    Text(formatTime(time: route.expectedTravelTime))
                        .font(.title)
                        .fontWeight(.bold)
                        .foregroundColor(.primary)
                }
                
                Spacer()
                
                VStack(alignment: .trailing, spacing: 4) {
                    Text("Distance")
                        .font(.subheadline)
                        .foregroundColor(.secondary)
                    Text(String(format: "%.1f km", route.distance / 1000.0))
                        .font(.title2)
                        .fontWeight(.semibold)
                        .foregroundColor(.primary)
                }
            }
            
            Divider()
            
            HStack(spacing: 16) {
                Button(action: {
                    withAnimation {
                        clearRoute()
                        searchQuery = ""
                    }
                }) {
                    HStack {
                        Image(systemName: "xmark")
                        Text("Clear")
                    }
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color.red.opacity(0.15))
                    .foregroundColor(.red)
                    .cornerRadius(12)
                }
                
                Button(action: { showSaveAlert = true }) {
                    HStack {
                        Image(systemName: "star.fill")
                        Text("Save")
                    }
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color.blue)
                    .foregroundColor(.white)
                    .cornerRadius(12)
                    .shadow(color: Color.blue.opacity(0.3), radius: 5, x: 0, y: 3)
                }
            }
        }
        .padding(20)
        .background(Material.ultraThinMaterial)
        .cornerRadius(24)
        .shadow(color: Color.black.opacity(0.2), radius: 15, x: 0, y: 8)
        .padding(.horizontal)
    }
    
    // MARK: - Actions & Business Logic
    private func performSearch() {
        guard !searchQuery.isEmpty else { return }
        isSearchFocused = false
        isCalculatingRoute = true
        
        APIService.shared.searchLocation(query: searchQuery, region: region) { mapItems in
            guard let mapItem = mapItems.first else {
                isCalculatingRoute = false
                return
            }
            
            calculateRouteTo(coordinate: mapItem.placemark.coordinate)
        }
    }
    
    private func calculateRouteTo(coordinate: CLLocationCoordinate2D) {
        destinationCoordinate = coordinate
        
        let sourceCoordinate = locationVM.userLocation ?? region.center
        
        APIService.shared.calculateRoute(from: sourceCoordinate, to: coordinate) { calculatedRoute, error in
            withAnimation {
                self.route = calculatedRoute
                self.isCalculatingRoute = false
            }
        }
    }
    
    private func clearRoute() {
        route = nil
        destinationCoordinate = nil
    }
    
    private func saveCurrentRoute() {
        guard let dest = destinationCoordinate, let r = route, !newRouteName.isEmpty else { return }
        
        let newRoute = RouteModel(
            name: newRouteName,
            destinationLat: dest.latitude,
            destinationLon: dest.longitude,
            estimatedTime: r.expectedTravelTime,
            distance: r.distance
        )
        
        var savedRoutes: [RouteModel] = []
        if let data = UserDefaults.standard.data(forKey: "savedRoutes"),
           let decoded = try? JSONDecoder().decode([RouteModel].self, from: data) {
            savedRoutes = decoded
        }
        
        savedRoutes.append(newRoute)
        
        if let encoded = try? JSONEncoder().encode(savedRoutes) {
            UserDefaults.standard.set(encoded, forKey: "savedRoutes")
        }
        
        newRouteName = ""
    }
    
    private func formatTime(time: TimeInterval) -> String {
        let formatter = DateComponentsFormatter()
        formatter.allowedUnits = [.hour, .minute]
        formatter.unitsStyle = .abbreviated
        return formatter.string(from: time) ?? ""
    }
}
