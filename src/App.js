import React, { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";

const App = () => {
  const [rides, setRides] = useState([]);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState("");
  const socketRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!latitude || !longitude || !radius) {
      alert("Please enter all values");
      return;
    }

    try {
      // Fetch initial rides from REST API
      const res = await fetch(
        `http://192.168.1.11:5000/v1/ride/nearby?latitude=${latitude}&longitude=${longitude}&radius=${radius}`
      );
      if (!res.ok) throw new Error("Failed to fetch nearby rides");
      const data = await res.json();

      if (data.data && Array.isArray(data.data)) {
        setRides(data.data);
      }

      // Connect to Socket.IO and subscribe
      if (!socketRef.current) {
        socketRef.current = io("http://192.168.1.11:5000");

        socketRef.current.on("connect", () => {
          console.log("Connected to socket:", socketRef.current.id);
          socketRef.current.emit("subscribe_nearby", {
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            radius: parseFloat(radius),
          });
        });

        socketRef.current.on("nearby_ride", (ride) => {
          console.log("Received nearby ride:", ride);
          setRides((prevRides) => {
            const exists = prevRides.some((r) => r.id === ride.id);
            if (exists) return prevRides;
            return [...prevRides, ride];
          });
        });

        socketRef.current.on("disconnect", () => {
          console.log("Socket disconnected");
        });
      } else {
        // Already connected socket, just emit new subscription
        socketRef.current.emit("subscribe_nearby", {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          radius: parseFloat(radius),
        });
      }
    } catch (err) {
      console.error("Error fetching rides or setting up socket:", err);
    }
  };

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  return (
    <div>
      <h2>Find Nearby Rides</h2>

      <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
        <input
          type="number"
          placeholder="Latitude"
          value={latitude}
          onChange={(e) => setLatitude(e.target.value)}
          step="any"
        />
        <input
          type="number"
          placeholder="Longitude"
          value={longitude}
          onChange={(e) => setLongitude(e.target.value)}
          step="any"
        />
        <input
          type="number"
          placeholder="Radius (km)"
          value={radius}
          onChange={(e) => setRadius(e.target.value)}
          step="any"
        />
        <button type="submit">Submit</button>
      </form>

      <h3>Nearby Rides</h3>
      {rides.length === 0 ? (
        <p>No nearby rides found.</p>
      ) : (
        <ul>
          {rides.map((ride, i) => (
            <li key={ride.id || i}>
              <p>
                <strong>Ride ID:</strong> {ride.id}
                <br />
                <strong>Passenger Fare:</strong> {ride.passenger_fare}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default App;
