import express from "express";
import bodyParser from "body-parser";
import axios from "axios";
import "dotenv/config";
import { URLSearchParams } from 'url';
global.URLSearchParams = URLSearchParams

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

const port = 3000;
// const API_KEY = process.env.API_KEY;
const API_KEY = process.env.API_KEY;
var searchTerm, description;
var channelId;
var URL;
var channelName;
var thumbnail;
var items;

app.get("/", (req, res) => {
  res.render("index.ejs");
});

app.get("/search", async (req, res) => {
  try {
    URL = `https://youtube.googleapis.com/youtube/v3/search?key=${API_KEY}&q=${searchTerm}&type=channel&part=snippet`;
    const response = await axios.get(URL);
    items = response.data.items;
    res.render("search.ejs", {
      items: items,
      searchTerm: searchTerm,
    });
  } catch (error) {
    console.log(error.respone);
    res.status(500);
  }
});

function formatNumber(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(2) + 'K';
  return n.toLocaleString(); // for comma-separation in small numbers
}


app.get("/details", async (req, res) => {
  try {
    const { channelId, channelName, thumbnail, description } = req.query;

    if (!channelId) {
      return res.status(400).send("Channel ID is required");
    }

    const baseURL = `https://youtube.googleapis.com/youtube/v3/channels?key=${API_KEY}&id=${channelId}&part=`;

    const [statsRes, topicRes] = await Promise.all([
      axios.get(baseURL + "statistics"),
      axios.get(baseURL + "topicDetails"),
    ]);

    const statistics = statsRes.data.items[0].statistics;
    const topicDetails =
      topicRes.data.items[0].topicDetails?.topicCategories || [];

    const items = {
      stats: {
        viewCount: formatNumber(parseInt(statistics.viewCount)),
        subscriberCount: formatNumber(parseInt(statistics.subscriberCount)),
        videoCount: formatNumber(parseInt(statistics.videoCount))
      },
      topic: topicDetails,
      channelName,
      thumbnail,
      channelId,
      description,
    };

    res.render("details.ejs", { items });
  } catch (error) {
    // console.error("Error:", error.response?.data || error.message);
    res.status(500).send("Failed to fetch channel details");
  }
});

app.post("/search", (req, res) => {
  searchTerm = req.body.searchTerm;
  res.redirect("/search");
});

app.post("/details", (req, res) => {
  const { channelId, channelName, thumbnail, description } = req.body;

  const query = new URLSearchParams({
    channelId,
    channelName,
    thumbnail,
    description,
  }).toString();

  res.redirect(`/details?${query}`);
});

app.listen(port, () => {
  console.log("Server started on port", port);
});
