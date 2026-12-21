/**
 * AES MARKET — Composant MapView (Étape 6)
 * Carte interactive avec OpenStreetMap + Leaflet.
 * Affiche les annonces sous forme de marqueurs cliquables.
 */
import React, { useEffect, useRef } from 'react'
import type { MapPoint } from '@hooks/useGeo'

interface MapViewProps {
  points?:     MapPoint[]
  center?:     { lat: number; lng: number }
  zoom?:       number
  height?:     string
  onMarkerClick?: (point: MapPoint) => void
  showUserLocation?: boolean
}

export default function MapView({
  points = [],
  center = { lat: 7.54, lng: -5.55 },   // Centre Afrique de l'Ouest
  zoom = 6,
  height = '400px',
  onMarkerClick,
  showUserLocation = false,
}: MapViewProps) {
  const mapRef     = useRef<HTMLDivElement>(null)
  const leafletRef = useRef<any>(null)

  useEffect(() => {
    if (!mapRef.current || leafletRef.current) return

    // Charger Leaflet dynamiquement
    const loadLeaflet = async () => {
      // Injecter le CSS Leaflet
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link')
        link.id   = 'leaflet-css'
        link.rel  = 'stylesheet'
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
        document.head.appendChild(link)
      }

      // Charger le JS Leaflet
      if (!(window as any).L) {
        await new Promise<void>((resolve) => {
          const script  = document.createElement('script')
          script.src    = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
          script.onload = () => resolve()
          document.head.appendChild(script)
        })
      }

      const L = (window as any).L
      if (!L || !mapRef.current) return

      // Initialiser la carte
      const map = L.map(mapRef.current).setView([center.lat, center.lng], zoom)
      leafletRef.current = map

      // Tuiles OpenStreetMap
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map)

      // Marqueur personnalisé pour les annonces
      const createIcon = (emoji: string) => L.divIcon({
        html: `<div style="
          background: white;
          border: 2px solid #FF6B35;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
          font-size: 16px;
        ">
          <span style="transform: rotate(45deg)">${emoji}</span>
        </div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36],
      })

      // Ajouter les marqueurs
      points.forEach((point) => {
        if (!point.lat || !point.lng) return
        const marker = L.marker([point.lat, point.lng], {
          icon: createIcon(point.category_icon || '📦'),
        }).addTo(map)

        // Popup au survol
        marker.bindPopup(`
          <div style="min-width: 180px; font-family: Inter, sans-serif;">
            <p style="font-weight: 600; font-size: 13px; margin: 0 0 4px; line-height: 1.3;">${point.title}</p>
            <p style="color: #FF6B35; font-weight: 700; margin: 0 0 6px;">${point.price}</p>
            <p style="color: #94a3b8; font-size: 12px; margin: 0 0 8px;">📍 ${point.city}</p>
            <a href="/annonces/${point.slug}"
               style="display: block; text-align: center; background: #FF6B35; color: white;
                      padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 600;
                      text-decoration: none;">
              Voir l'annonce →
            </a>
          </div>
        `, { maxWidth: 240 })

        if (onMarkerClick) {
          marker.on('click', () => onMarkerClick(point))
        }
      })

      // Position utilisateur
      if (showUserLocation && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const userIcon = L.divIcon({
            html: `<div style="
              width: 16px; height: 16px;
              background: #3B82F6; border: 3px solid white;
              border-radius: 50%; box-shadow: 0 0 0 4px rgba(59,130,246,0.3);
            "></div>`,
            className: '',
            iconSize: [16, 16],
            iconAnchor: [8, 8],
          })
          L.marker([pos.coords.latitude, pos.coords.longitude], { icon: userIcon })
            .addTo(map)
            .bindPopup('📍 Votre position')
        })
      }

      // Ajuster le zoom pour voir tous les marqueurs
      if (points.length > 1) {
        const validPoints = points.filter((p) => p.lat && p.lng)
        if (validPoints.length > 0) {
          const bounds = L.latLngBounds(validPoints.map((p) => [p.lat, p.lng]))
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 })
        }
      }
    }

    loadLeaflet()

    return () => {
      if (leafletRef.current) {
        leafletRef.current.remove()
        leafletRef.current = null
      }
    }
  }, [])

  // Mettre à jour les marqueurs quand les points changent
  useEffect(() => {
    if (!leafletRef.current) return
    // Les marqueurs sont rechargés via le useEffect principal
    // Pour des performances optimales, on pourrait gérer la diff ici
  }, [points])

  return (
    <div
      ref={mapRef}
      style={{ height, width: '100%' }}
      className='rounded-2xl overflow-hidden shadow-card z-0'
    />
  )
}

// ─── Variante carte mini (pour les annonces) ──────────────────────────────────
export function MiniMap({ city, lat, lng, height = '200px' }: {
  city: string
  lat?: number
  lng?: number
  height?: string
}) {
  if (!lat || !lng) return null

  return (
    <MapView
      points={[{
        id: 'single',
        slug: '',
        title: city,
        price: '',
        lat,
        lng,
        city,
        category_icon: '📍',
      }]}
      center={{ lat, lng }}
      zoom={13}
      height={height}
    />
  )
}
