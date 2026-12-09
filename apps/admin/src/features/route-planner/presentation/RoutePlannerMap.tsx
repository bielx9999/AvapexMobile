import { Activity, Eye, Layers, Maximize } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ensureGoogleMaps, googleMapsMapId } from '../../../core/googleMaps/googleMapsLoader';
import type { RouteTemplatePoint } from '../../shared/domain/models';

type RoutePlannerMapProps = {
  addingVia: boolean;
  canEdit: boolean;
  onMapClick: (latitude: number, longitude: number) => void;
  onRouteDrag: (viaPoints: Array<{ latitude: number; longitude: number }>) => void;
  path: Array<{ latitude: number; longitude: number }>;
  points: RouteTemplatePoint[];
};

const brazilCenter = { lat: -15.78, lng: -47.93 };
type MapStyle = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';
type SelectedLocation = { latitude: number; longitude: number };

export function RoutePlannerMap({ addingVia, canEdit, onMapClick, onRouteDrag, path, points }: RoutePlannerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const previewPathRef = useRef<google.maps.LatLngLiteral[]>([]);
  const dragStateRef = useRef<RouteDragState | null>(null);
  const dragMarkerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const pointsRef = useRef<RouteTemplatePoint[]>([]);
  const clickListenerRef = useRef<google.maps.MapsEventListener | null>(null);
  const mapMoveListenerRef = useRef<google.maps.MapsEventListener | null>(null);
  const mapUpListenerRef = useRef<google.maps.MapsEventListener | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const onRouteDragRef = useRef(onRouteDrag);
  const addingViaRef = useRef(addingVia);
  const skipNextFitRef = useRef(false);
  const routeRequestKeyRef = useRef('');
  const fitKeyRef = useRef('');
  const routeRequestTimeoutRef = useRef<number | null>(null);
  const routeRequestIdRef = useRef(0);
  const [mapReady, setMapReady] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyle>('roadmap');
  const [trafficVisible, setTrafficVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [error, setError] = useState('');
  const [routeError, setRouteError] = useState('');
  const pointKey = useMemo(() => points.map((point) => `${point.id}:${point.type}:${point.latitude.toFixed(6)},${point.longitude.toFixed(6)}`).join('|'), [points]);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    onRouteDragRef.current = onRouteDrag;
  }, [onRouteDrag]);

  useEffect(() => {
    addingViaRef.current = addingVia;
  }, [addingVia]);

  useEffect(() => {
    pointsRef.current = points;
  }, [points]);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      try {
        await ensureGoogleMaps(['maps', 'marker', 'routes']);
        if (cancelled || !containerRef.current) return;
        mapRef.current = new google.maps.Map(containerRef.current, {
          center: brazilCenter,
          zoom: 4,
          mapId: googleMapsMapId,
          mapTypeControl: false,
          fullscreenControl: true,
          fullscreenControlOptions: { position: google.maps.ControlPosition.LEFT_BOTTOM },
          streetViewControl: true,
          streetViewControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
          zoomControl: true,
          scaleControl: true,
          clickableIcons: false,
          keyboardShortcuts: true,
          gestureHandling: 'greedy',
        });
        infoWindowRef.current = new google.maps.InfoWindow({ maxWidth: 300 });
        trafficLayerRef.current = new google.maps.TrafficLayer();
        clickListenerRef.current = mapRef.current.addListener('click', (event: google.maps.MapMouseEvent) => {
          if (!event.latLng) return;
          const latitude = event.latLng.lat();
          const longitude = event.latLng.lng();
          onMapClickRef.current(latitude, longitude);
          if (addingViaRef.current) return;
          setSelectedLocation({ latitude, longitude });
          const content = createLocationInfo({ latitude, longitude });
          infoWindowRef.current?.setContent(content);
          infoWindowRef.current?.setPosition(event.latLng);
          infoWindowRef.current?.open({ map: mapRef.current });
        });
        mapMoveListenerRef.current = mapRef.current.addListener('mousemove', (event: google.maps.MapMouseEvent) => moveRouteDrag(event.latLng));
        mapUpListenerRef.current = mapRef.current.addListener('mouseup', (event: google.maps.MapMouseEvent) => finishRouteDrag(event.latLng));
        document.addEventListener('mouseup', handleDocumentMouseUp);
        setMapReady(true);
      } catch (mapError) {
        setError(mapError instanceof Error ? mapError.message : 'Erro ao carregar o mapa.');
      }
    }
    void initialize();
    return () => {
      cancelled = true;
      clickListenerRef.current?.remove();
      mapMoveListenerRef.current?.remove();
      mapUpListenerRef.current?.remove();
      document.removeEventListener('mouseup', handleDocumentMouseUp);
      cancelRouteDrag();
      if (routeRequestTimeoutRef.current !== null) window.clearTimeout(routeRequestTimeoutRef.current);
      routeRequestIdRef.current += 1;
      markersRef.current.forEach((marker) => { marker.map = null; });
      infoWindowRef.current?.close();
      trafficLayerRef.current?.setMap(null);
      polylineRef.current?.setMap(null);
    };
    // Os handlers de arraste so usam refs; o mapa e criado uma unica vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || typeof google === 'undefined') return;

    markersRef.current.forEach((marker) => { marker.map = null; });
    markersRef.current = points.map((point, index) => {
      const pin = new google.maps.marker.PinElement({
        background: point.type === 'via' ? '#ffffff' : point.type === 'stop' ? '#18181b' : '#ffcf24',
        borderColor: '#18181b',
        glyphText: point.type === 'via' ? 'V' : `${index + 1}`,
        glyphColor: point.type === 'stop' ? '#ffffff' : '#18181b',
        scale: point.type === 'origin' || point.type === 'destination' ? 1.1 : 0.9,
      });
      const marker = new google.maps.marker.AdvancedMarkerElement({
        map,
        position: { lat: point.latitude, lng: point.longitude },
        title: point.type === 'via' && canEdit ? 'Ponto VIA. Arraste para ajustar o desvio.' : `${point.reference} - ${point.city}/${point.uf}`,
        gmpClickable: true,
        gmpDraggable: point.type === 'via' && canEdit,
        zIndex: point.type === 'via' ? 10 : 5,
      });
      marker.append(pin);
      if (point.type === 'via' && canEdit) {
        marker.addListener('dragend', () => {
          const position = marker.position;
          if (position) moveViaPoint(point.id, new google.maps.LatLng(position).toJSON());
        });
      }
      marker.addEventListener('gmp-click', () => {
        setSelectedLocation({ latitude: point.latitude, longitude: point.longitude });
        infoWindowRef.current?.setContent(createLocationInfo(point));
        infoWindowRef.current?.open({ map, anchor: marker });
      });
      return marker;
    });

  }, [canEdit, mapReady, points]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    mapRef.current.setMapTypeId(mapStyle);
  }, [mapReady, mapStyle]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !trafficLayerRef.current) return;
    trafficLayerRef.current.setMap(trafficVisible ? mapRef.current : null);
  }, [mapReady, trafficVisible]);

  function openStreetView() {
    const map = mapRef.current;
    if (!map || !selectedLocation) return;
    const panorama = map.getStreetView();
    panorama.setPosition({ lat: selectedLocation.latitude, lng: selectedLocation.longitude });
    panorama.setPov({ heading: 0, pitch: 0 });
    panorama.setVisible(true);
  }

  function fitRoute() {
    const map = mapRef.current;
    if (!map) return;
    const locations = path.length ? path : points;
    if (locations.length === 1) {
      map.setCenter({ lat: locations[0].latitude, lng: locations[0].longitude });
      map.setZoom(14);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    locations.forEach((location) => bounds.extend({ lat: location.latitude, lng: location.longitude }));
    if (!bounds.isEmpty()) map.fitBounds(bounds, 56);
  }

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || typeof google === 'undefined') return;
    const origin = points.find((point) => point.type === 'origin');
    const destination = points.find((point) => point.type === 'destination');
    const routeKey = `${canEdit ? 'edit' : 'view'}:${pointKey}`;
    if (routeKey === routeRequestKeyRef.current) return;
    routeRequestKeyRef.current = routeKey;

    cancelRouteDrag();
    if (origin && destination && canEdit) {
      if (routeRequestTimeoutRef.current !== null) window.clearTimeout(routeRequestTimeoutRef.current);
      const requestId = ++routeRequestIdRef.current;
      const orderedPoints = [origin, ...points.filter((point) => point.type === 'stop' || point.type === 'via'), destination];
      routeRequestTimeoutRef.current = window.setTimeout(() => {
        routeRequestTimeoutRef.current = null;
        computeEditableRoute(orderedPoints)
          .then((routePath) => {
            if (requestId !== routeRequestIdRef.current) return;
            setRouteError('');
            drawRoutePolyline(routePath, true);
          })
          .catch((routeFailure: unknown) => {
            if (requestId !== routeRequestIdRef.current) return;
            console.error('Falha ao desenhar o percurso editavel', routeFailure);
            setRouteError('O Google Maps nao conseguiu desenhar o percurso entre os pontos. Verifique os pontos da rota e tente novamente.');
            drawRoutePolyline(orderedPoints.map(coordinate), true);
          });
      }, 250);
    } else {
      routeRequestIdRef.current += 1;
      if (routeRequestTimeoutRef.current !== null) window.clearTimeout(routeRequestTimeoutRef.current);
      routeRequestTimeoutRef.current = null;
      drawRoutePolyline(path.map((point) => ({ lat: point.latitude, lng: point.longitude })), false);
    }

    if (skipNextFitRef.current) {
      skipNextFitRef.current = false;
      return;
    }
    if (routeKey === fitKeyRef.current) return;
    fitKeyRef.current = routeKey;
    const bounds = new google.maps.LatLngBounds();
    (path.length ? path : points).forEach((point) => {
      bounds.extend({
        lat: 'latitude' in point ? point.latitude : 0,
        lng: 'longitude' in point ? point.longitude : 0,
      });
    });
    if (!bounds.isEmpty()) map.fitBounds(bounds, 56);
    // drawRoutePolyline so usa refs; nao precisa ser dependencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit, mapReady, path, points, pointKey]);

  function drawRoutePolyline(routePath: google.maps.LatLngLiteral[], editable: boolean) {
    const map = mapRef.current;
    polylineRef.current?.setMap(null);
    polylineRef.current = null;
    previewPathRef.current = editable ? routePath : [];
    if (!map || routePath.length < 2) return;
    const polyline = new google.maps.Polyline({
      map,
      path: routePath,
      strokeColor: editable ? '#2563eb' : '#18181b',
      strokeOpacity: 0.92,
      strokeWeight: editable ? 6 : 5,
      clickable: editable,
      zIndex: 1,
    });
    if (editable) {
      polyline.addListener('mousedown', (event: google.maps.PolyMouseEvent) => startRouteDrag(event.latLng));
      polyline.addListener('mousemove', (event: google.maps.PolyMouseEvent) => moveRouteDrag(event.latLng));
      polyline.addListener('mouseup', (event: google.maps.PolyMouseEvent) => finishRouteDrag(event.latLng));
      polyline.addListener('click', (event: google.maps.PolyMouseEvent) => {
        if (addingViaRef.current && event.latLng) onMapClickRef.current(event.latLng.lat(), event.latLng.lng());
      });
    }
    polylineRef.current = polyline;
  }

  function startRouteDrag(latLng: google.maps.LatLng | null | undefined) {
    const map = mapRef.current;
    if (!map || !latLng || addingViaRef.current || previewPathRef.current.length < 2) return;
    const anchorIndex = nearestPathIndex(previewPathRef.current, latLng.toJSON());
    dragStateRef.current = { anchorIndex, position: latLng.toJSON(), moved: false };
    map.setOptions({ gestureHandling: 'none' });
    const handle = document.createElement('div');
    handle.style.cssText = 'width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #2563eb;box-shadow:0 1px 4px rgba(0,0,0,.35);transform:translateY(7px)';
    dragMarkerRef.current = new google.maps.marker.AdvancedMarkerElement({ map, position: latLng, content: handle, zIndex: 1000 });
  }

  function moveRouteDrag(latLng: google.maps.LatLng | null | undefined) {
    const drag = dragStateRef.current;
    if (!drag || !latLng) return;
    drag.position = latLng.toJSON();
    drag.moved = true;
    if (dragMarkerRef.current) dragMarkerRef.current.position = drag.position;
  }

  function finishRouteDrag(latLng: google.maps.LatLng | null | undefined) {
    const drag = dragStateRef.current;
    if (!drag) return;
    if (latLng) drag.position = latLng.toJSON();
    cancelRouteDrag();
    if (!drag.moved) return;
    const routePath = previewPathRef.current;
    const existingVia = pointsRef.current
      .filter((point) => point.type === 'via')
      .map((point) => ({ latitude: point.latitude, longitude: point.longitude, order: nearestPathIndex(routePath, coordinate(point)) }));
    const viaPoints = [...existingVia, { latitude: drag.position.lat, longitude: drag.position.lng, order: drag.anchorIndex + 0.5 }]
      .sort((a, b) => a.order - b.order)
      .map(({ latitude, longitude }) => ({ latitude, longitude }));
    skipNextFitRef.current = true;
    onRouteDragRef.current(viaPoints);
  }

  function cancelRouteDrag() {
    if (dragMarkerRef.current) dragMarkerRef.current.map = null;
    dragMarkerRef.current = null;
    if (dragStateRef.current) mapRef.current?.setOptions({ gestureHandling: 'greedy' });
    dragStateRef.current = null;
  }

  function handleDocumentMouseUp() {
    if (dragStateRef.current) finishRouteDrag(null);
  }

  function moveViaPoint(pointId: string, latLng: google.maps.LatLngLiteral) {
    const viaPoints = pointsRef.current
      .filter((point) => point.type === 'via')
      .map((point) => (point.id === pointId ? { latitude: latLng.lat, longitude: latLng.lng } : { latitude: point.latitude, longitude: point.longitude }));
    skipNextFitRef.current = true;
    onRouteDragRef.current(viaPoints);
  }

  if (error) {
    return <div className="flex h-full min-h-[520px] items-center justify-center bg-zinc-100 p-6 text-center text-sm font-medium text-red-700">{error}</div>;
  }
  return (
    <div className={`relative h-full min-h-[520px] overflow-hidden bg-zinc-100 ${addingVia ? 'cursor-crosshair' : ''}`}>
      <div className="h-full min-h-[520px] w-full" ref={containerRef} />
      <div className="absolute right-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-end gap-1.5 rounded-lg border border-zinc-200 bg-white/95 p-1.5 shadow-md sm:right-4 sm:top-4">
        <label className="sr-only" htmlFor="route-map-style">Estilo do mapa</label>
        <span className="flex items-center px-1 text-zinc-500"><Layers aria-hidden="true" size={16} /></span>
        <select className="ui-input h-9 min-w-28 border-0 bg-transparent px-2 text-xs font-medium text-zinc-800 focus:ring-0" id="route-map-style" onChange={(event) => setMapStyle(event.target.value as MapStyle)} title="Estilo do mapa" value={mapStyle}>
          <option value="roadmap">Mapa</option>
          <option value="satellite">Satélite</option>
          <option value="hybrid">Híbrido</option>
          <option value="terrain">Terreno</option>
        </select>
        <button aria-pressed={trafficVisible} className={`ui-icon-button h-9 w-9 ${trafficVisible ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 bg-white text-zinc-700'}`} onClick={() => setTrafficVisible((visible) => !visible)} title={trafficVisible ? 'Ocultar trânsito' : 'Mostrar trânsito'} type="button"><Activity size={16} /></button>
        <button aria-label="Enquadrar rota" className="ui-icon-button h-9 w-9 border-zinc-200 bg-white text-zinc-700" onClick={fitRoute} title="Enquadrar rota" type="button"><Maximize size={16} /></button>
        <button className="ui-button h-9 gap-1.5 border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 disabled:cursor-not-allowed disabled:opacity-40" disabled={!selectedLocation} onClick={openStreetView} title="Abrir Street View na localização selecionada" type="button"><Eye size={15} /><span>Street View</span></button>
      </div>
      {canEdit && points.length > 1 ? (
        <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-white/95 px-3 py-2 text-xs font-medium text-zinc-700 shadow-lg ring-1 ring-zinc-200">
          Puxe a linha azul para criar um desvio. Arraste os pinos V para ajustar.
        </div>
      ) : null}
      {canEdit && routeError ? (
        <div className="absolute inset-x-4 bottom-4 z-10 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 shadow-lg ring-1 ring-red-200">
          {routeError}
        </div>
      ) : null}
    </div>
  );
}

function createLocationInfo(point: RouteTemplatePoint | SelectedLocation) {
  const content = document.createElement('div');
  content.style.cssText = 'max-width:260px;padding:3px 2px;color:#18181b;font:13px/1.45 Arial,sans-serif';
  const title = document.createElement('strong');
  title.textContent = 'reference' in point ? point.reference : 'Localização do mapa';
  title.style.cssText = 'display:block;margin-bottom:4px;font-size:14px';
  content.append(title);
  if ('reference' in point) {
    const place = document.createElement('div');
    place.textContent = [point.city, point.uf].filter(Boolean).join(' / ');
    place.style.cssText = 'margin-bottom:3px;color:#52525b';
    content.append(place);
    const address = document.createElement('div');
    address.textContent = point.address;
    address.style.cssText = 'margin-bottom:5px;color:#52525b';
    content.append(address);
  }
  const coordinates = document.createElement('div');
  coordinates.textContent = `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`;
  coordinates.style.cssText = 'color:#71717a;font-size:11px';
  content.append(coordinates);
  return content;
}

function coordinate(point: RouteTemplatePoint): google.maps.LatLngLiteral {
  return { lat: point.latitude, lng: point.longitude };
}

type RouteDragState = { anchorIndex: number; position: google.maps.LatLngLiteral; moved: boolean };

async function computeEditableRoute(orderedPoints: RouteTemplatePoint[]): Promise<google.maps.LatLngLiteral[]> {
  const origin = orderedPoints[0];
  const destination = orderedPoints[orderedPoints.length - 1];
  const response = await google.maps.routes.Route.computeRoutes({
    origin: coordinate(origin),
    destination: coordinate(destination),
    intermediates: orderedPoints.slice(1, -1).map((point) => ({ location: coordinate(point), via: point.type === 'via' })),
    travelMode: 'DRIVING',
    routingPreference: 'TRAFFIC_UNAWARE',
    fields: ['path'],
  });
  const routePath = response.routes?.[0]?.path ?? [];
  if (routePath.length < 2) throw new Error('Rota sem trajeto.');
  return routePath.map((point) => ({ lat: point.lat, lng: point.lng }));
}

function nearestPathIndex(routePath: google.maps.LatLngLiteral[], target: google.maps.LatLngLiteral) {
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  const cosLat = Math.cos((target.lat * Math.PI) / 180);
  routePath.forEach((point, index) => {
    const dLat = point.lat - target.lat;
    const dLng = (point.lng - target.lng) * cosLat;
    const distance = dLat * dLat + dLng * dLng;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });
  return bestIndex;
}
