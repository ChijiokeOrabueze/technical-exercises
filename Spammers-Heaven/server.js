import { createServer } from "node:http";

const Input = (label, name, type = "text") => {
  return `
    <div style='width: 100%; display: flex; flex-direction: column; gap: 2px;'>
      <label htmlFor=${name}>${label}</label>
      <input style='width: 100%; height: 30px;' id=${name} name=${name} type=${type} />
    </div>
  `;
};

export const server = createServer(async (req, res) => {
  if (req.url === "/submit" && req.method === "POST") {
    const chunks = await req.reduce((acc, chunk) => {
      acc.push(chunk);
      return acc;
    }, []);

    const data = Object.fromEntries(
      new URLSearchParams(Buffer.concat(chunks).toString()),
    );
    res.writeHead(303, { location: `/thank-you?name=${data.name}` });
    return res.end();
  }

  res.writeHead(200, { "content-type": "text/html" });

  const body = (() => {
    if (req.url?.startsWith("/thank-you")) {
      const user = new URL(req.url, "http://localhost:3000/").searchParams.get(
        "name",
      );
      return `
        <div style='width: 100%; height: 100%; text-align: center; padding-top: 50%;'>
          <h3>Thanks for subscribing! ${user}</h3>
        </div>
      `;
    }

    return `
      <form action='/submit' method='POST' style=' width: 100%; align-self: start; display: flex; flex-direction: column; gap: 8px;'>
        ${Input("Name", "name")}
        ${Input("Username", "username")}
        ${Input("Email", "email", "email")}

        <button type='submit'; style='cursor: pointer; border: 1px solid black; border-radius: 5px; padding: 10px;' >Sign Up</button>
      <form>
    `;
  })();

  res.write(`
        <div style='margin: 20px auto; width: 40vw; height: 100vh;'>
          <h1>Spammers Hell</h1>
          <p>Welcome to the best of the best</p>
          ${body}
        </div>
    `);

  res.end();
});

server.listen(8080, () => console.log("Server is litening!"));
