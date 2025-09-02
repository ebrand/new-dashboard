import React, { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { isPointInPolygon, findCustomerRegion } from '../utils/pointInPolygon';
import type { Point } from '../utils/pointInPolygon';

interface Region {
  id: string;
  name: string;
  customer_count?: string;
  customerCount?: string;
  actualRevenue: number;
  coordinates: Array<{
    lat: string;
    long: string;
    order: number;
    position: string;
  }>;
  // Support both naming conventions
  border_color?: string;
  border_opacity?: string;
  fill_color?: string;
  fill_opacity?: string;
  borderColor?: string;
  borderOpacity?: string;
  fillColor?: string;
  fillOpacity?: string;
}

interface Customer {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  regionId?: string;
  isActive?: boolean;
  activeStatus?: string; // "Active", "Late", or "Lost"
  lastSaleDate?: string;
}

interface RegionalMapProps {
  selectedRegionId: string | null;
  selectedRegionIds: string[];
  customerStatusFilter: 'all' | 'active' | 'late' | 'lost' | 'none';
  multiSelectMode: boolean;
}

const RegionalMap: React.FC<RegionalMapProps> = ({ selectedRegionId, selectedRegionIds, customerStatusFilter, multiSelectMode }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [polygons, setPolygons] = useState<google.maps.Polygon[]>([]);
  const [customerMarkers, setCustomerMarkers] = useState<google.maps.Marker[]>([]);
  const [debugMode, setDebugMode] = useState(false);
  const [hasZoomedForMultiSelect, setHasZoomedForMultiSelect] = useState(false);

  // Mock data for fallback when API is not available
  const mockRegions = [
    {
      id: '1',
      name: 'North Austin',
      customer_count: '435',
      actualRevenue: 85989,
      boundaryCoordinates: [
        { latitude: 30.4881, longitude: -97.5686 },
        { latitude: 30.4886, longitude: -97.7352 },
        { latitude: 30.4443, longitude: -97.9950 },
        { latitude: 30.4834, longitude: -97.8838 },
        { latitude: 30.4556, longitude: -98.0036 }
      ]
    },
    {
      id: '2', 
      name: 'South Austin',
      customer_count: '451',
      actualRevenue: 100889,
      boundaryCoordinates: [
        { latitude: 30.1672, longitude: -97.7929 },
        { latitude: 30.3649, longitude: -97.8017 },
        { latitude: 30.3739, longitude: -97.8093 },
        { latitude: 30.2640, longitude: -97.7509 },
        { latitude: 30.2745, longitude: -97.7722 }
      ]
    }
  ];

  const initializeMap = async () => {
    console.log('Starting map initialization...');
    if (!mapRef.current) {
      console.log('Map ref not available');
      return;
    }

    console.log('Map ref available, creating loader...');
    const loader = new Loader({
      apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
      version: "weekly",
      libraries: ["geometry"]
    });

    try {
      console.log('Loading Google Maps API...');
      await loader.load();
      console.log('Google Maps API loaded successfully');
      
      const mapInstance = new google.maps.Map(mapRef.current, {
        zoom             : 7,
        center           : { lat: 30.2672, lng: -97.7431 },   // Austin, TX
        mapTypeId        : 'terrain',
        mapTypeControl   : false,                             // Show Map/Satellite/Terrain toggle
        streetViewControl: false,                             // Show Street View icon
        fullscreenControl: false,                             // Show fullscreen button
        zoomControl      : false,                             // Show zoom controls (+ and - buttons)
        scaleControl     : false,                             // Show scale indicator
        rotateControl    : false,                             // Hide rotate control (not commonly used)
        styles           : [
          // Hide all points of interest (businesses, restaurants, etc.)
          {
            featureType: "poi",
            stylers: [{ visibility: "off" }]
          },
          // Hide business labels specifically
          {
            featureType: "poi.business",
            stylers: [{ visibility: "off" }]
          },
          // Hide attractions
          {
            featureType: "poi.attraction",
            stylers: [{ visibility: "off" }]
          },
          // Hide government buildings
          {
            featureType: "poi.government",
            stylers: [{ visibility: "off" }]
          },
          // Hide medical facilities
          {
            featureType: "poi.medical",
            stylers: [{ visibility: "off" }]
          },
          // Hide parks (optional - keep if you want to see parks)
          {
            featureType: "poi.park",
            stylers: [{ visibility: "simplified" }]
          },
          // Hide places of worship
          {
            featureType: "poi.place_of_worship",
            stylers: [{ visibility: "off" }]
          },
          // Hide schools
          {
            featureType: "poi.school",
            stylers: [{ visibility: "off" }]
          },
          // Hide sports complexes
          {
            featureType: "poi.sports_complex",
            stylers: [{ visibility: "off" }]
          }
        ]
      });

      console.log('Map instance created, setting state...');
      setMap(mapInstance);
      setLoading(false); // Set loading to false once map is initialized
      console.log('Map initialization complete');
    } catch (error) {
      console.error('Error loading Google Maps:', error);
      setError('Failed to load Google Maps. Please check your API key.');
      setLoading(false);
    }
  };

  const createPolygons = () => {
    if (!map) return;

    // Clear existing polygons
    polygons.forEach(polygon => polygon.setMap(null));

    // Use actual regions data if available, otherwise fall back to mock data
    let regionsToDisplay = regions.length > 0 ? regions : mockRegions;
    
    // Filter to selected region(s) 
    if (selectedRegionId) {
      // Single region selected
      regionsToDisplay = regionsToDisplay.filter(region => region.id === selectedRegionId);
    } else if (selectedRegionIds.length > 0) {
      // Multiple regions selected
      regionsToDisplay = regionsToDisplay.filter(region => selectedRegionIds.includes(region.id));
    }
    
    const maxRevenue = Math.max(...regionsToDisplay.map(r => r.actualRevenue || 0));
    const newPolygons: google.maps.Polygon[] = [];

    regionsToDisplay.forEach((region) => {
      // Convert boundary coordinates to Google Maps LatLng
      let paths: google.maps.LatLng[] = [];
      
      if ('coordinates' in region && region.coordinates) {
        // Real data from Cosmos DB
        paths = region.coordinates
          .sort((a, b) => a.order - b.order) // Sort by order
          .map(coord => ({
            lat: parseFloat(coord.lat),
            lng: parseFloat(coord.long)
          }));
      } else if ('boundaryCoordinates' in region) {
        // Mock data fallback
        paths = (region as any).boundaryCoordinates.map((coord: any) => ({
          lat: coord.latitude,
          lng: coord.longitude
        }));
      }

      if (paths.length === 0) return; // Skip regions without coordinates

      // Use custom colors from the region data, or fall back to revenue-based colors
      // Support both naming conventions (snake_case and camelCase)
      let fillColor = region.fill_color || region.fillColor || '#ffff00';
      let fillOpacity = parseFloat(region.fill_opacity || region.fillOpacity || '0.2');
      let strokeColor = region.border_color || region.borderColor || '#000000';
      let strokeOpacity = parseFloat(region.border_opacity || region.borderOpacity || '1.0');

      // Create polygon with custom styling
      const polygon = new google.maps.Polygon({
        paths        : paths,
        strokeColor  : strokeColor,
        strokeOpacity: strokeOpacity,
        strokeWeight : 2,
        fillColor    : fillColor,
        fillOpacity  : fillOpacity,
        clickable    : true
      });

      polygon.setMap(map);
      newPolygons.push(polygon);

      // Create info window for region
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div class="p-3">
            <h3 class="font-bold text-lg">${region.name}</h3>
            <p><strong>Revenue:</strong> $${(region.actualRevenue || 0).toLocaleString()}</p>
            <p><strong>Customers:</strong> ${region.customer_count || region.customerCount || (region as any).customerCount?.toLocaleString() || 'N/A'}</p>
            <p><strong>Coordinates:</strong> ${('coordinates' in region) ? region.coordinates.length : (region as any).boundaryCoordinates?.length || 0} points</p>
          </div>
        `
      });

      // Calculate center of polygon for info window placement
      const bounds = new google.maps.LatLngBounds();
      paths.forEach(path => bounds.extend(path));
      const center = bounds.getCenter();

      // Add click listener
      polygon.addListener('click', (event: google.maps.MapMouseEvent) => {
        infoWindow.setPosition(event.latLng || center);
        infoWindow.open(map);
      });
    });

    setPolygons(newPolygons);
    
    // Center map on the region(s) being displayed
    // Skip auto-zoom in multi-select mode to prevent unwanted zoom changes
    if (regionsToDisplay.length > 0 && !multiSelectMode) {
      const bounds = new google.maps.LatLngBounds();
      regionsToDisplay.forEach((region) => {
        let coordinates: google.maps.LatLng[] = [];
        
        if ('coordinates' in region && region.coordinates) {
          coordinates = region.coordinates
            .sort((a, b) => a.order - b.order)
            .map(coord => new google.maps.LatLng(parseFloat(coord.lat), parseFloat(coord.long)));
        } else if ('boundaryCoordinates' in region) {
          coordinates = (region as any).boundaryCoordinates.map((coord: any) => 
            new google.maps.LatLng(coord.latitude, coord.longitude)
          );
        }
        
        coordinates.forEach(coord => bounds.extend(coord));
      });
      
      if (!bounds.isEmpty()) {
        map.fitBounds(bounds);
        // Add some padding and limit zoom level for single regions
        setTimeout(() => {
          if (selectedRegionId) {
            // For single regions, limit max zoom
            const currentZoom = map.getZoom();
            if (currentZoom && currentZoom > 12) {
              map.setZoom(12);
            }
          } else {
            // For all regions, ensure we're not too zoomed in
            const currentZoom = map.getZoom();
            if (currentZoom && currentZoom > 8) {
              map.setZoom(8);
            }
          }
        }, 100);
      }
    }
  };

  const createCustomerMarkers = () => {
    if (!map || regions.length === 0) return;

    // Clear existing customer markers
    customerMarkers.forEach(marker => marker.setMap(null));

    // Only show customers when a specific region is selected
    // Hide customers when showing all regions or when 'none' filter is selected
    let customersToDisplay: Customer[] = [];
    
    // If 'none' filter is selected, show no customers
    if (customerStatusFilter === 'none') {
      customersToDisplay = [];
    } else if (selectedRegionId) {
      // Single region selected - calculate which region each customer belongs to using point-in-polygon
      customersToDisplay = customers.filter(customer => {
        if (!customer.latitude || !customer.longitude) return false;
        
        // Apply status filter
        if (customerStatusFilter !== 'all' && customerStatusFilter !== 'none') {
          const targetStatus = customerStatusFilter.charAt(0).toUpperCase() + customerStatusFilter.slice(1); // Capitalize first letter
          if (customer.activeStatus !== targetStatus) return false;
        }
        
        const customerPoint: Point = {
          lat: customer.latitude,
          lng: customer.longitude
        };
        
        const customerRegionId = findCustomerRegion(customerPoint, regions);
        return customerRegionId === selectedRegionId;
      });
    } else if (selectedRegionIds.length > 0) {
      // Multiple regions selected - show customers in any of the selected regions
      customersToDisplay = customers.filter(customer => {
        if (!customer.latitude || !customer.longitude) return false;
        
        // Apply status filter
        if (customerStatusFilter !== 'all' && customerStatusFilter !== 'none') {
          const targetStatus = customerStatusFilter.charAt(0).toUpperCase() + customerStatusFilter.slice(1); // Capitalize first letter
          if (customer.activeStatus !== targetStatus) return false;
        }
        
        const customerPoint: Point = {
          lat: customer.latitude,
          lng: customer.longitude
        };
        
        const customerRegionId = findCustomerRegion(customerPoint, regions);
        return customerRegionId && selectedRegionIds.includes(customerRegionId);
      });
    }
    // When selectedRegionId is null (Show All), customersToDisplay remains empty array

    const newMarkers: google.maps.Marker[] = [];

    customersToDisplay.forEach(customer => {
      if (!customer.latitude || !customer.longitude) return;

      // Determine marker color based on customer status
      let fillColor = '#ffff00'; // Default yellow
      let statusColor = 'text-gray-600';
      let statusText = customer.activeStatus || 'Unknown';
      
      switch (customer.activeStatus) {
        case 'Active':
          fillColor = '#1de064ff'; // Green
          statusColor = 'text-green-600';
          break;
        case 'Late':
          fillColor = '#f9ce85ff'; // Yellow/Orange
          statusColor = 'text-yellow-600';
          break;
        case 'Lost':
          fillColor = '#e84949ff'; // Red
          statusColor = 'text-red-600';
          break;
      }

      // Create a small dot marker for the customer
      const marker = new google.maps.Marker({
        position: {
          lat: customer.latitude,
          lng: customer.longitude
        },
        map: map,
        title: customer.name,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 4,
          fillColor: fillColor,
          fillOpacity: 0.8,
          strokeColor: '#000000',
          strokeWeight: 1
        }
      });

      // Format last sale date for display
      let lastSaleDateDisplay = 'No sales recorded';
      if (customer.lastSaleDate) {
        try {
          const saleDate = new Date(customer.lastSaleDate);
          lastSaleDateDisplay = saleDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          });
        } catch (error) {
          lastSaleDateDisplay = customer.lastSaleDate; // Fallback to raw value if parsing fails
        }
      }

      // Create info window for customer
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div class="p-2">
            <h4 class="font-bold">${customer.name}</h4>
            <p class="text-sm text-gray-600">Customer Location</p>
            <p class="text-xs ${statusColor}">Status: ${statusText}</p>
            <p class="text-xs text-gray-500">Last Sale: ${lastSaleDateDisplay}</p>
          </div>
        `
      });

      // Add click listener
      marker.addListener('click', () => {
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
    });

    setCustomerMarkers(newMarkers);
  };

  useEffect(() => {
    console.log('Component mounted, initializing map...');
    initializeMap();
    
    // Fallback timeout - if map doesn't load in 10 seconds, stop loading
    const timeout = setTimeout(() => {
      console.log('Map loading timeout reached, forcing mock data');
      if (loading) {
        setLoading(false);
        setError(null);
      }
    }, 10000);
    
    return () => clearTimeout(timeout);
  }, [loading]);

  useEffect(() => {
    console.log('Map state changed:', !!map, 'Regions count:', regions.length, 'Selected region:', selectedRegionId);
    if (map) {
      console.log('Creating polygons...');
      createPolygons();
    }
  }, [map, regions, selectedRegionId, selectedRegionIds]);

  // Handle multi-select mode zoom-to-all behavior
  useEffect(() => {
    if (map && regions.length > 0 && multiSelectMode && !hasZoomedForMultiSelect) {
      // When entering multi-select mode, zoom to show all regions
      const allRegionsBounds = new google.maps.LatLngBounds();
      regions.forEach((region) => {
        if ('coordinates' in region && region.coordinates) {
          region.coordinates.forEach(coord => {
            allRegionsBounds.extend(new google.maps.LatLng(parseFloat(coord.lat), parseFloat(coord.long)));
          });
        }
      });
      
      if (!allRegionsBounds.isEmpty()) {
        map.fitBounds(allRegionsBounds);
        setTimeout(() => {
          const currentZoom = map.getZoom();
          if (currentZoom && currentZoom > 8) {
            map.setZoom(8);
          }
        }, 100);
        setHasZoomedForMultiSelect(true);
      }
    }
    
    // Reset zoom flag when exiting multi-select mode
    if (!multiSelectMode && hasZoomedForMultiSelect) {
      setHasZoomedForMultiSelect(false);
    }
  }, [map, regions, multiSelectMode, hasZoomedForMultiSelect]);

  useEffect(() => {
    const fetchRegions = async () => {
      console.log('Fetch regions useEffect triggered, map available:', !!map);
      if (!map) return; // Don't fetch until map is ready
      
      try {
        console.log('Fetching regions from API...');
        const response = await fetch('http://localhost:7071/api/regions-cosmos');
        
        if (!response.ok) {
          throw new Error('Failed to fetch regions');
        }
        
        const data = await response.json();
        console.log('Regions fetched successfully:', data.length, 'regions');
        setRegions(data);
      } catch (err) {
        console.error('Error fetching regions:', err);
        // Fall back to mock data - don't set error, just use mock
        console.log('Falling back to mock regions');
        setRegions([]);
      }
    };

    fetchRegions();
  }, [map]);

  useEffect(() => {
    const fetchCustomers = async () => {
      console.log('Fetch customers useEffect triggered, map available:', !!map);
      if (!map) return; // Don't fetch until map is ready
      
      try {
        console.log('Fetching customers from API...');
        const response = await fetch('http://localhost:7071/api/customers');
        
        if (!response.ok) {
          throw new Error('Failed to fetch customers');
        }
        
        const data = await response.json();
        console.log('Customers fetched successfully:', data.length, 'customers');
        // Filter customers that have valid coordinates (don't pre-filter by status)
        const customersWithCoords = data.filter((customer: Customer) => 
          customer.latitude && customer.longitude
        );
        console.log('Customers with coordinates:', customersWithCoords.length);
        setCustomers(customersWithCoords);
      } catch (err) {
        console.error('Error fetching customers:', err);
        setCustomers([]);
      }
    };

    fetchCustomers();
  }, [map]);

  useEffect(() => {
    console.log('Customer markers useEffect triggered, map:', !!map, 'customers:', customers.length, 'regions:', regions.length);
    if (map && customers.length > 0) {
      console.log('Creating customer markers...');
      createCustomerMarkers();
    }
  }, [map, customers, regions, selectedRegionId, selectedRegionIds, customerStatusFilter]);

  if (loading && !debugMode) {
    console.log('Rendering loading state, loading:', loading, 'map:', !!map);
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brewery-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading map...</p>
          <button 
            onClick={() => {
              console.log('Debug mode activated - bypassing Google Maps');
              setDebugMode(true);
              setLoading(false);
              setError(null);
            }}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Skip Maps (Debug)
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-red-600 font-medium">Error Loading Map</p>
          <p className="text-gray-600 text-sm mt-2">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full">
      {debugMode ? (
        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">🗺️</div>
            <p className="text-gray-600 font-medium">Map in Debug Mode</p>
            <p className="text-sm text-gray-500 mt-2">Using mock regions data</p>
            <button 
              onClick={() => {
                setDebugMode(false);
                setLoading(true);
                initializeMap();
              }}
              className="mt-4 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Try Load Maps Again
            </button>
          </div>
        </div>
      ) : (
        <div 
          ref={mapRef} 
          className="w-full h-full"
        />
      )}
    </div>
  );
};

export default RegionalMap;