const Integration = require('../models/Integration');
const Organization = require('../models/Organization');
const Repo = require('../models/Repo');
const Commit = require('../models/Commit');
const Pull = require('../models/Pull');
const Issue = require('../models/Issue');
const User = require('../models/User');
const Changelog = require('../models/Changelog');
const { fetchAllPages } = require('../helpers/githubApi');

const getIntegration = async () => {
    return await Integration.findOne().sort({ connectedAt: -1 });
};

exports.syncData = async (req, res) => {
    try {
        const integration = await getIntegration();
        if (!integration) return res.status(401).json({ message: 'Not connected' });

        const token = integration.accessToken;
        const integrationId = integration._id;

        // 1. Fetch Organizations
        const orgs = await fetchAllPages('/user/orgs', token);
        await Organization.deleteMany({ integrationId });
        const orgDocs = orgs.map(org => ({
            integrationId,
            githubId: org.id,
            login: org.login,
            avatarUrl: org.avatar_url,
            description: org.description,
            url: org.url
        }));
        await Organization.insertMany(orgDocs);

        // 2. Fetch Repos (for user and orgs)
        // For simplicity, let's fetch user repos and repos for each org
        let allRepos = await fetchAllPages('/user/repos', token, { type: 'all' });

        // Remove duplicates if any
        const uniqueRepos = new Map();
        allRepos.forEach(repo => uniqueRepos.set(repo.id, repo));

        await Repo.deleteMany({ integrationId });
        const repoDocs = Array.from(uniqueRepos.values()).map(repo => ({
            integrationId,
            githubId: repo.id,
            name: repo.name,
            fullName: repo.full_name,
            private: repo.private,
            owner: repo.owner,
            htmlUrl: repo.html_url,
            description: repo.description,
            language: repo.language,
            stargazersCount: repo.stargazers_count,
            watchersCount: repo.watchers_count,
            forksCount: repo.forks_count
        }));
        await Repo.insertMany(repoDocs);

        // 3. Fetch Commits, Pulls, Issues for each Repo
        // CAUTION: This can be heavy. Limiting to a few repos for demo if needed, but requirements say "handle thousands".
        // We will loop through repos.

        // Clear existing data first
        await Commit.deleteMany({ integrationId });
        await Pull.deleteMany({ integrationId });
        await Issue.deleteMany({ integrationId });

        for (const repo of repoDocs) {
            const owner = repo.owner.login;
            const name = repo.name;
            const repoFullName = repo.fullName;

            // Commits
            try {
                const commits = await fetchAllPages(`/repos/${owner}/${name}/commits`, token);
                const commitDocs = commits.map(c => ({
                    integrationId,
                    sha: c.sha,
                    nodeId: c.node_id,
                    commit: c.commit,
                    author: c.author,
                    committer: c.committer,
                    htmlUrl: c.html_url,
                    repoName: repoFullName
                }));
                if (commitDocs.length) await Commit.insertMany(commitDocs);
            } catch (e) { console.log(`Failed to fetch commits for ${repoFullName}: ${e.message}`); }

            // Pulls
            try {
                const pulls = await fetchAllPages(`/repos/${owner}/${name}/pulls`, token, { state: 'all' });
                const pullDocs = pulls.map(p => ({
                    integrationId,
                    githubId: p.id,
                    number: p.number,
                    state: p.state,
                    title: p.title,
                    user: p.user,
                    body: p.body,
                    createdAt: p.created_at,
                    updatedAt: p.updated_at,
                    closedAt: p.closed_at,
                    mergedAt: p.merged_at,
                    repoName: repoFullName
                }));
                if (pullDocs.length) await Pull.insertMany(pullDocs);
            } catch (e) { console.log(`Failed to fetch pulls for ${repoFullName}: ${e.message}`); }

            // Issues
            try {
                const issues = await fetchAllPages(`/repos/${owner}/${name}/issues`, token, { state: 'all' });
                const issueDocs = issues.map(i => ({
                    integrationId,
                    githubId: i.id,
                    number: i.number,
                    title: i.title,
                    user: i.user,
                    state: i.state,
                    body: i.body,
                    createdAt: i.created_at,
                    updatedAt: i.updated_at,
                    closedAt: i.closed_at,
                    repoName: repoFullName
                }));
                if (issueDocs.length) await Issue.insertMany(issueDocs);

                // Changelogs (Issue Events)
                // Fetching events for ALL issues might be too heavy (API limits).
                // Requirement says "Organizations/repos/issues/changelogs".
                // We will fetch events for the fetched issues.
                // To avoid hitting rate limits too hard, we might limit this or do it sequentially.
                // For this task, we'll do it for the issues we just fetched.

                try {
                    // Optimization: Fetch events for the repo issues in bulk if possible? No, GitHub API is per issue.
                    // We will iterate issues.
                    const issueNumbers = issueDocs.map(i => i.number);
                    for (const num of issueNumbers) {
                        try {
                            const events = await fetchAllPages(`/repos/${owner}/${name}/issues/${num}/events`, token);
                            const eventDocs = events.map(e => ({
                                integrationId,
                                githubId: e.id,
                                issueNumber: num,
                                event: e.event,
                                actor: e.actor,
                                commitId: e.commit_id,
                                createdAt: e.created_at,
                                repoName: repoFullName
                            }));
                            if (eventDocs.length) await Changelog.insertMany(eventDocs);
                        } catch (err) {
                            // Ignore individual issue event fetch errors
                        }
                    }
                } catch (e) { console.log(`Failed to fetch changelogs for ${repoFullName}: ${e.message}`); }

            } catch (e) { console.log(`Failed to fetch issues for ${repoFullName}: ${e.message}`); }
        }

        // 4. Fetch Users (Members of Orgs)
        await User.deleteMany({ integrationId });
        for (const org of orgDocs) {
            try {
                const members = await fetchAllPages(`/orgs/${org.login}/members`, token);
                const userDocs = members.map(u => ({
                    integrationId,
                    githubId: u.id,
                    login: u.login,
                    avatarUrl: u.avatar_url,
                    htmlUrl: u.html_url,
                    type: u.type
                }));
                if (userDocs.length) await User.insertMany(userDocs);
            } catch (e) { console.log(`Failed to fetch members for ${org.login}: ${e.message}`); }
        }

        // Update last synced
        integration.lastSyncedAt = new Date();
        await integration.save();

        res.json({ message: 'Sync completed successfully' });

    } catch (error) {
        console.error('Sync Error:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.getData = async (req, res) => {
    try {
        const { collection } = req.params;
        const { startRow, endRow, sortModel, filterModel, globalSearch } = req.body;

        let Model;
        switch (collection) {
            case 'organizations': Model = Organization; break;
            case 'repos': Model = Repo; break;
            case 'commits': Model = Commit; break;
            case 'pulls': Model = Pull; break;
            case 'issues': Model = Issue; break;
            case 'changelogs': Model = Changelog; break;
            case 'users': Model = User; break;
            default: return res.status(400).json({ message: 'Invalid collection' });
        }

        const integration = await getIntegration();
        if (!integration) return res.status(401).json({ message: 'Not connected' });

        let query = { integrationId: integration._id };

        // Global Search
        if (globalSearch) {
            // Simple regex search on all string fields (simplified for performance)
            // In production, use text indexes.
            // For this task, we'll try to search in a few common fields based on collection
            const searchRegex = new RegExp(globalSearch, 'i');
            const orConditions = [];

            // Generic approach: find string fields in schema paths (simplified)
            // For now, hardcode common fields
            if (collection === 'repos') orConditions.push({ name: searchRegex }, { fullName: searchRegex }, { description: searchRegex });
            if (collection === 'commits') orConditions.push({ sha: searchRegex }, { 'commit.message': searchRegex }, { repoName: searchRegex });
            if (collection === 'pulls' || collection === 'issues') orConditions.push({ title: searchRegex }, { body: searchRegex }, { repoName: searchRegex });
            if (collection === 'users' || collection === 'organizations') orConditions.push({ login: searchRegex });

            if (orConditions.length > 0) {
                query.$or = orConditions;
            }
        }

        // AG Grid Filtering
        if (filterModel) {
            // Implement basic filtering logic based on AG Grid filter models
            // Example: { field: { filterType: 'text', type: 'contains', filter: 'abc' } }
            Object.keys(filterModel).forEach(key => {
                const filter = filterModel[key];
                if (filter.filterType === 'text') {
                    if (filter.type === 'contains') {
                        query[key] = { $regex: filter.filter, $options: 'i' };
                    } else if (filter.type === 'equals') {
                        query[key] = filter.filter;
                    }
                    // Add other types as needed
                } else if (filter.filterType === 'number') {
                    if (filter.type === 'equals') query[key] = filter.filter;
                    if (filter.type === 'greaterThan') query[key] = { $gt: filter.filter };
                    if (filter.type === 'lessThan') query[key] = { $lt: filter.filter };
                }
            });
        }

        // Sorting
        let sort = {};
        if (sortModel && sortModel.length > 0) {
            sortModel.forEach(item => {
                sort[item.colId] = item.sort === 'asc' ? 1 : -1;
            });
        } else {
            sort = { _id: 1 }; // Default sort
        }

        const totalCount = await Model.countDocuments(query);

        const rows = await Model.find(query)
            .sort(sort)
            .skip(startRow)
            .limit(endRow - startRow);

        res.json({
            rows,
            lastRow: totalCount
        });

    } catch (error) {
        console.error('Get Data Error:', error);
        res.status(500).json({ error: error.message });
    }
};
