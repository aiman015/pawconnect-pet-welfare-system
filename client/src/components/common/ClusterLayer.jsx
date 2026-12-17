import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

const ClusterLayer = ({ items = [] }) => {
  const map = useMap();
  const navigate = useNavigate();

  useEffect(() => {
    if (!map) return undefined;

    const clusterGroup = new MarkerClusterGroup({
      maxClusterRadius: 48,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
    });

    items.forEach((item) => {
      if (!Array.isArray(item.position) || item.position.length !== 2) return;
      const marker = L.marker(item.position, { icon: item.icon });
      if (item.popupHtml) {
        marker.bindPopup(item.popupHtml);
      }
      marker.on('popupopen', (e) => {
        const container = e.popup.getElement();
        if (!container) return;
        const routeButtons = container.querySelectorAll('[data-route]');
        routeButtons.forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.preventDefault();
            const target = btn.getAttribute('data-route');
            if (target) navigate(target);
          });
        });
      });
      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);
    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [map, items, navigate]);

  return null;
};

export default ClusterLayer;
