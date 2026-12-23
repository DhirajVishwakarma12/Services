
const socket = io();

if (navigator.geolocation) {

    navigator.geolocation.watchPosition(
        (position) => {

            const { latitude, longitude } = position.coords;

            socket.emit("send-location", {
                latitude,
                longitude
            });

        },

        (error) => {
            console.log("Geolocation Error:", error);
        },

        {
            enableHighAccuracy: true,
            timeout: 3000,
            maximumAge: 0
        }
    );

} else {
    console.log("Geolocation is not supported by this browser.");
}

const map = L.map("map").setView([0,0], 16);

// OpenStreetMap tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; TXO Ltd"
}).addTo(map);


const markers ={};

socket.on("receive-location",function(data){
    const {id,latitude,longitude} =data;

    map.setView([latitude,longitude])

    if(markers[id]){
        markers[id].setLatLng([latitude,longitude])
    }else{
        markers[id] = L.marker([latitude,longitude]).addTo(map)
    }
})

socket.on("user-disconnect",function(id){
    if(markers[id]){
        map.removeLayer(markers[id])
        delete markers[id]
    }
})