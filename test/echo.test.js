const chai = require("chai");
const chaiHttp = require("chai-http");
const app = require("../server");

const { expect } = chai;
chai.use(chaiHttp);

let server;

// Superagent/chai-http helper: force response body to be a Buffer (no JSON/text auto parsing)
function asBuffer(res, cb) {
  res.setEncoding("binary");
  let data = "";
  res.on("data", (chunk) => { data += chunk; });
  res.on("end", () => cb(null, Buffer.from(data, "binary")));
}

describe("Echo Server", () => {
  before((done) => {
    server = app.listen(0, done); // random free port
  });

  after((done) => {
    if (server && server.listening) return server.close(done);
    done();
  });

  it("echoes plain text and preserves content-type", (done) => {
    const text = "this is a test";

    chai.request(server)
      .post("/")
      .set("Content-Type", "text/plain")
      .buffer(true)
      .parse(asBuffer)
      .send(text)
      .end((err, res) => {
        if (err) return done(err);

        expect(res).to.have.status(200);
        expect(res.headers["content-type"]).to.include("text/plain");

        // compare raw bytes
        expect(res.body.toString("utf8")).to.equal(text);
        done();
      });
  });

  it("echoes JSON bytes and preserves content-type", (done) => {
    const json = JSON.stringify({ message: "hello world" });

    chai.request(server)
      .post("/")
      .set("Content-Type", "application/json")
      .buffer(true)
      .parse(asBuffer)
      // IMPORTANT: send the JSON STRING so your echo server returns the same bytes
      .send(json)
      .end((err, res) => {
        if (err) return done(err);

        expect(res).to.have.status(200);
        expect(res.headers["content-type"]).to.include("application/json");
        expect(res.body.toString("utf8")).to.equal(json);

        done();
      });
  });

  it("handles empty body (returns empty response) and defaults content-type when missing", (done) => {
    chai.request(server)
      .post("/")
      // no Content-Type header set
      .buffer(true)
      .parse(asBuffer)
      .send() // empty
      .end((err, res) => {
        if (err) return done(err);

        expect(res).to.have.status(200);

        // server default if request header missing
        expect(res.headers["content-type"]).to.include("text/plain");

        // should be empty
        expect(res.body.length).to.equal(0);
        done();
      });
  });

  it("handles empty body while preserving provided content-type", (done) => {
    chai.request(server)
      .post("/")
      .set("Content-Type", "application/octet-stream")
      .buffer(true)
      .parse(asBuffer)
      .send() // empty
      .end((err, res) => {
        if (err) return done(err);

        expect(res).to.have.status(200);
        expect(res.headers["content-type"]).to.include("application/octet-stream");
        expect(res.body.length).to.equal(0);

        done();
      });
  });
});
