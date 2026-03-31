# Smart Commute Companion 🚗🗺

An iOS application built with SwiftUI, CoreLocation, and MapKit that helps users track their daily commute routes, estimate travel times, and save their favorite destinations.

## Features
- **Live Location Detection**: Automatically centers the map on the user's current GPS location.
- **Search Destination**: Use natural language search to find places on the map.
- **Route Computation**: Retrieves the optimal driving route, travel distance, and Estimated Time of Arrival (ETA).
- **Save Favorite Routes**: Bookmark recurrent trips (e.g., Home, Work) for quick single-tap calculations.
- **Dark Mode Ready**: Aesthetic UI seamlessly integrating bright map layers and dark aesthetics.

## Tech Stack
- **Swift 5 & SwiftUI**
- **CoreLocation** (GPS and User Location permissions)
- **MapKit** (MKMapView, MKDirections, MKLocalSearch)
- **Combine** (Reactive data flow)
- **UserDefaults** (Persistence)

## How to Run

Since this application requires Xcode to compile for iOS, follow these steps if you received these files on a Windows PC:

1. Transfer the entire `SmartCommuteApp` directory to a macOS machine.
2. Open Xcode. You can either open the folder natively or create a new "App" project and drag these files into the project navigator.
3. Select an iOS Simulator (e.g., iPhone 15 Pro). 
4. Hit `Cmd + R` to Build and Run! 

*Note: For CoreLocation to simulate properly in the Xcode Simulator, navigate to Features -> Location in the Simulator menu and select a simulated location (e.g., Apple).*

## Screenshots
*(You can place your demo screenshots here once running on the simulator)*
