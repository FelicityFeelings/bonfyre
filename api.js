const YOUTUBE_API_KEYS = [
    "AIzaSyDLoGGd9slnoxhKzx1BBPXI9ijnBnn2MDI",
    "AIzaSyDdi6PbHe80cHlolrQ7mAX4ib-3LweKkw4"
];

let currentKeyIndex = 0;

function getYouTubeApiKey() {
    return YOUTUBE_API_KEYS[currentKeyIndex];
}

function switchYouTubeApiKey() {
    if (currentKeyIndex < YOUTUBE_API_KEYS.length - 1) {
        currentKeyIndex++;
        console.log("Switching to backup YouTube API key.");
        return true;
    }

    console.error("All YouTube API keys have reached their quota.");
    return false;
}

async function youtubeRequest(url, params = {}) {
    while (true) {
        const requestParams = new URLSearchParams({
            ...params,
            key: getYouTubeApiKey()
        });

        const response = await fetch(
            `${url}?${requestParams.toString()}`
        );

        const data = await response.json();

        if (response.ok) {
            return data;
        }

        const reason = data?.error?.errors?.[0]?.reason;

        if (
            (reason === "quotaExceeded" ||
             reason === "dailyLimitExceeded") &&
            switchYouTubeApiKey()
        ) {
            continue;
        }

        throw new Error(
            data?.error?.message || "YouTube API request failed."
        );
    }
}
