import { createServer } from "node:http";

/**
 * One labeled field for the signup form.
 *
 * The label's `for` matches the input's `id`, so a test can find the
 * field by its visible label.
 *
 * @param {string} label Text shown beside the field.
 * @param {string} name Used as both the input name and its id.
 * @param {string} [type="text"]
 * @returns {string}
 */
const Input = (label, name, type = "text") => {
  return `
    <div style='width: 100%; display: flex; flex-direction: column; gap: 2px;'>
      <label for=${name}>${label}</label>
      <input style='width: 100%; height: 30px;' id=${name} name=${name} type=${type} />
    </div>
  `;
};

/**
 * Signup page and its form handler.
 *
 * Any request other than `POST /submit` returns HTML. `/` is the form.
 * `/thank-you` is the page shown after a successful signup. The form posts
 * URL-encoded fields to `/submit`, which does not render a page of its own:
 * it redirects, so a refresh does not submit the form a second time.
 */
export const server = createServer(async (req, res) => {
  if (req.url === "/submit" && req.method === "POST") {
    // The body arrives as chunks. Reduce them to one buffer, then parse
    // the URL-encoded fields into a plain object.
    const chunks = await req.reduce((acc, chunk) => {
      acc.push(chunk);
      return acc;
    }, []);

    const data = Object.fromEntries(
      new URLSearchParams(Buffer.concat(chunks).toString()),
    );

    // 303 sends the browser to the thank-you page with a GET.
    res.writeHead(303, { location: `/thank-you?name=${data.name}` });
    return res.end();
  }

  res.writeHead(200, { "content-type": "text/html" });

  const body = (() => {
    if (req.url?.startsWith("/thank-you")) {
      // The name is the query string set by the redirect. A base is
      // required because `req.url` is only the path and the query.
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
