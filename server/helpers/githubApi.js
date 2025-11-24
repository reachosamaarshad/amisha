const axios = require('axios');

const githubApi = axios.create({
    baseURL: 'https://api.github.com',
    headers: {
        Accept: 'application/vnd.github.v3+json'
    }
});

const fetchAllPages = async (url, accessToken, params = {}) => {
    let results = [];
    let page = 1;
    let hasNextPage = true;

    while (hasNextPage) {
        try {
            const response = await githubApi.get(url, {
                headers: { Authorization: `Bearer ${accessToken}` },
                params: { ...params, page, per_page: 100 }
            });

            results = results.concat(response.data);

            // Check Link header for next page
            const linkHeader = response.headers.link;
            if (linkHeader && linkHeader.includes('rel="next"')) {
                page++;
            } else {
                hasNextPage = false;
            }
        } catch (error) {
            console.error(`Error fetching ${url}:`, error.message);
            hasNextPage = false; // Stop on error
        }
    }
    return results;
};

module.exports = { githubApi, fetchAllPages };
