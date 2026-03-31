import Foundation
import CoreLocation

struct RouteModel: Identifiable, Codable {
    var id = UUID()
    var name: String
    var destinationLat: Double
    var destinationLon: Double
    var estimatedTime: TimeInterval // in seconds
    var distance: Double // in meters
    var createdDate = Date()
    
    var coordinate: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: destinationLat, longitude: destinationLon)
    }
}
