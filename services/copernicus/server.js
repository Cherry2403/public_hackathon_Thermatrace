// server.js
import express from 'express';
import fetch from 'node-fetch';

const app = express();
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

// Refresh token function
async function getToken() {
  const res = await fetch(
    'https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: 'sh-2209fe6b-7b20-41cd-bbc8-8c43362ccf6d',
        client_secret: '3pAVlSPxh137LA8HG6CxcYPzSO19IXWs'
      })
    }
  );
  const data = await res.json();
  return data.access_token;
}

// Tile endpoint — MapLibre will call this with {z}/{x}/{y}
app.get('/tiles/:z/:x/:y', async (req, res) => {
  const { z, x, y } = req.params;

  // Convert tile coords to bbox
  const bbox = tileToBbox(parseInt(x), parseInt(y), parseInt(z));

  const token = await getToken();

  const response = await fetch('https://sh.dataspace.copernicus.eu/api/v1/process', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      input: {
        bounds: { bbox },
        data: [{
          type: 'sentinel-3-slstr',
          dataFilter: {
            timeRange: {
              from: '2026-03-01T00:00:00Z',
              to: '2026-04-15T23:59:59Z'
            }
          }
        }]
      },
      output: {
        width: 256,
        height: 256,
        responses: [{
          identifier: 'default',
          format: { type: 'image/png' }
        }]
      },
      evalscript: `//VERSION=3
const blue_red = [
  [223, 0x002863],
  [253, 0x2e82ff],
  [263, 0x80b3ff],
  [272, 0xe0edff],
  [273, 0xffffff],
  [274, 0xfefce7],
  [283, 0xFDE191],
  [293, 0xf69855],
  [303, 0xec6927],
  [323, 0xaa2d1d],
];

const viz = new ColorRampVisualizer(blue_red);

function setup() {
  return {
    input: [{ bands: ["S8", "dataMask"] }],
    output: { bands: 4 }
  };
}

function evaluatePixel(samples) {
  let val = viz.process(samples.S8);
  val.push(samples.dataMask);
  return val;
}`
    })
  });

  const buffer = await response.buffer();
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400'); // cache 24hrs
  res.send(buffer);
});

// Convert XYZ tile to bbox [west, south, east, north]
function tileToBbox(x, y, z) {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, z);
  return [
    (x / Math.pow(2, z)) * 360 - 180,
    (Math.atan(Math.sinh(n)) * 180) / Math.PI,
    ((x + 1) / Math.pow(2, z)) * 360 - 180,
    (Math.atan(Math.sinh(Math.PI - (2 * Math.PI * (y + 1)) / Math.pow(2, z))) * 180) / Math.PI
  ];
}

app.listen(3000, () => console.log('Tile server running on :3000'));
