let device = null;
let server = null;
let writeCharacteristic = null;

const statusText = document.getElementById("status");
const filePreview = document.getElementById("filePreview");

// Scan and Connect
async function connectBluetooth() {
  try {
    statusText.innerText = "Status: Scanning for devices...";

    device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['0000ffe0-0000-1000-8000-00805f9b34fb']
    });

    device.addEventListener("gattserverdisconnected", onDisconnected);

    server = await device.gatt.connect();

    const service = await server.getPrimaryService(
      '0000ffe0-0000-1000-8000-00805f9b34fb'
    );

    writeCharacteristic = await service.getCharacteristic(
      '0000ffe1-0000-1000-8000-00805f9b34fb'
    );

    statusText.innerText = "Status: 🟢 Connected";
  } catch (err) {
    console.error(err);
    statusText.innerText = "Status: ❌ Connection Failed";
  }
}

// Send Dummy File
async function sendData() {
  if (!writeCharacteristic) {
    alert("Bluetooth not connected");
    return;
  }

  try {
    statusText.innerText = "Status: 🔄 Sending...";

    // DUMMY FILE
    const dummyFile = `
void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println("Hello IoT Device");
}
`;

    // EXACT DATA BEING SENT
    filePreview.textContent = dummyFile;

    const encoder = new TextEncoder();
    const data = encoder.encode(dummyFile);

    const CHUNK_SIZE = 500;

    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
      const chunk = data.slice(i, i + CHUNK_SIZE);
      await writeCharacteristic.writeValue(chunk);
      await delay(50);
    }

    statusText.innerText = "Status: ✅ Dummy file sent successfully";
  } catch (err) {
    console.error(err);
    statusText.innerText = "Status: ❌ Send failed";
  }
}

// Send .bin File
async function sendBinFile() {
  if (!writeCharacteristic) {
    alert("Bluetooth not connected");
    return;
  }

  const fileInput = document.getElementById("fileInput");
  const file = fileInput.files[0];

  if (!file) {
    alert("Please select a .bin file");
    return;
  }

  try {
    statusText.innerText = "Status: 🔄 Sending .bin file...";

    // Read file as raw bytes
    const arrayBuffer = await file.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);

    // Preview metadata
    filePreview.textContent =
      `File Name: ${file.name}\n` +
      `File Size: ${data.length} bytes\n\n` +
      `Binary data is being streamed over BLE in chunks...`;

    const CHUNK_SIZE = 1000; // BLE safe chunk size
    

    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
      const chunk = data.slice(i, i + CHUNK_SIZE);
      await writeCharacteristic.writeValue(chunk);
      await delay(30); // small delay to prevent BLE overload
    }

    statusText.innerText = "Status: ✅ .bin file sent successfully";

  } catch (err) {
    console.error(err);
    statusText.innerText = "Status: ❌ .bin transfer failed";
  }
}

// Handle Disconnect
function onDisconnected() {
  statusText.innerText = "Status: 🔴 Disconnected";
}

// Utility delay
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
