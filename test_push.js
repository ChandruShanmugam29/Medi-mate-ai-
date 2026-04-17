fetch("http://localhost:3000/api/webhooks/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Test", body: "Test body" }) })
  .then(async (res) => {
    console.log("Status:", res.status);
    console.log("Response:", await res.text());
  })
  .catch(console.error);
