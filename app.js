document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const initialState = document.getElementById('initial-state');
    const profileContainer = document.getElementById('profile-container');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const reposGrid = document.getElementById('repos-grid');

    const elements = {
        avatar: document.getElementById('avatar'),
        name: document.getElementById('name'),
        username: document.getElementById('username'),
        bio: document.getElementById('bio'),
        repos: document.getElementById('repos'),
        followers: document.getElementById('followers'),
        following: document.getElementById('following'),
        location: document.getElementById('location'),
        company: document.getElementById('company'),
        website: document.getElementById('website'),
        joined: document.getElementById('joined')
    };

    const API_URL = 'https://api.github.com/users/';

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        let inputVal = searchInput.value.trim();
        
        if (!inputVal) return;

        let username = inputVal;
        // Extract username if input is a GitHub profile URL
        if (inputVal.includes('github.com/')) {
            const parts = inputVal.split('github.com/');
            if (parts.length > 1) {
                username = parts[1].split('/')[0];
            }
        }

        // Reset UI
        initialState.classList.add('hidden');
        profileContainer.classList.add('hidden');
        errorMessage.classList.add('hidden');
        
        // Show loading state (can use subtle spinner on button later)
        const submitBtn = searchForm.querySelector('button');
        const originalBtnText = submitBtn.innerText;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';

        try {
            const userData = await fetchUserData(username);
            const userRepos = await fetchUserRepos(username);
            generateProfileFeedback(userData, userRepos);
            profileContainer.classList.remove('hidden');
        } catch (error) {
            showError(error.message);
        } finally {
            submitBtn.innerHTML = originalBtnText;
        }
    });

    async function fetchUserData(username) {
        const res = await fetch(API_URL + username);
        
        if (!res.ok) {
            if (res.status === 404) throw new Error('User not found.');
            else throw new Error('Error fetching data.');
        }

        const data = await res.json();
        
        elements.avatar.src = data.avatar_url;
        elements.name.innerText = data.name || data.login;
        elements.username.innerText = `@${data.login}`;
        elements.username.href = data.html_url;
        
        if (data.bio) {
            elements.bio.innerText = data.bio;
            elements.bio.classList.remove('hidden');
        } else {
            elements.bio.classList.add('hidden');
        }

        elements.repos.innerText = data.public_repos;
        elements.followers.innerText = data.followers;
        elements.following.innerText = data.following;

        updateDetailElement(elements.location, data.location);
        updateDetailElement(elements.company, data.company);
        
        // Website logic
        if (data.blog) {
            let websiteUrl = data.blog;
            if (!websiteUrl.startsWith('http')) {
                websiteUrl = 'https://' + websiteUrl;
            }
            elements.website.innerHTML = `<i class="fa-solid fa-link"></i> <a href="${websiteUrl}" target="_blank" class="accent-text" style="color:var(--text-main); font-weight: normal; text-decoration: none;">${data.blog.replace(/^https?:\/\//, '')}</a>`;
            elements.website.classList.remove('hidden');
        } else {
            elements.website.classList.add('hidden');
        }

        if (data.created_at) {
            const date = new Date(data.created_at);
            elements.joined.innerHTML = `<i class="fa-solid fa-calendar"></i> <span>Joined ${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>`;
            elements.joined.classList.remove('hidden');
        } else {
            elements.joined.classList.add('hidden');
        }
        return data;
    }

    async function fetchUserRepos(username) {
        const res = await fetch(`${API_URL}${username}/repos?sort=updated&per_page=6`);
        if (!res.ok) throw new Error('Error fetching repos.');
        
        const repos = await res.json();
        
        reposGrid.innerHTML = '';
        
        if (repos.length === 0) {
            reposGrid.innerHTML = '<p style="color: var(--text-muted); grid-column: 1/-1;">No public repositories found.</p>';
            return;
        }

        repos.forEach(repo => {
            const card = document.createElement('a');
            card.href = repo.html_url;
            card.target = "_blank";
            card.className = 'repo-card';

            const langStr = repo.language ? `<span class="repo-lang"><i class="fa-solid fa-circle" style="font-size: 0.6rem;"></i> ${repo.language}</span>` : '';
            
            // Clean description
            let desc = repo.description || 'No description available';
            if (desc.length > 80) desc = desc.substring(0, 77) + '...';

            card.innerHTML = `
                <div class="repo-name"><i class="fa-regular fa-folder-open"></i> ${repo.name}</div>
                <div class="repo-desc">${desc}</div>
                <div class="repo-stats">
                    ${langStr}
                    <span class="repo-stars"><i class="fa-regular fa-star"></i> ${repo.stargazers_count}</span>
                    <span class="repo-forks"><i class="fa-solid fa-code-fork"></i> ${repo.forks_count}</span>
                </div>
            `;
            reposGrid.appendChild(card);
        });
        return repos;
    }

    function generateProfileFeedback(userData, userRepos) {
        const feedbackEl = document.getElementById('profile-feedback-text');
        if (!feedbackEl) return;
        
        let feedbackItems = [];

        // Account age feedback
        if (userData.created_at) {
            const ageInYears = (new Date() - new Date(userData.created_at)) / (1000 * 60 * 60 * 24 * 365);
            if (ageInYears > 5) {
                feedbackItems.push("You are a GitHub veteran! Your long-standing presence shows great dedication to the platform.");
            } else if (ageInYears < 1) {
                feedbackItems.push("Welcome to GitHub! You're off to a great start on your coding journey.");
            }
        }

        // Repository volume feedback
        if (userData.public_repos > 50) {
            feedbackItems.push("You are highly prolific, with a large number of public repositories.");
        } else if (userData.public_repos === 0) {
            feedbackItems.push("You don't have any public repositories yet. Consider sharing your work to build a public portfolio!");
        }

        // Follower engagement feedback
        if (userData.followers > 100) {
            feedbackItems.push("You have a strong following, indicating your work is highly valued by the community.");
        } else if (userData.followers > 10) {
            feedbackItems.push("You are successfully building a nice network of developers around your work.");
        }

        // Language variety feedback
        const languages = new Set();
        userRepos.forEach(repo => {
            if (repo.language) languages.add(repo.language);
        });

        if (languages.size >= 3) {
            feedbackItems.push(`You exhibit great versatility by working with multiple technologies, such as ${Array.from(languages).slice(0, 3).join(', ')}.`);
        }

        if (feedbackItems.length === 0) {
            feedbackItems.push("You have a solid GitHub profile. Keep building consistently and engaging with the community!");
        }

        // Add a fun badge/emoji to make it engaging based on their repos or followers
        if (userData.followers > 1000) {
            feedbackItems.push("⭐ Influencer status!");
        }

        feedbackEl.innerHTML = feedbackItems.join(" <br><br> ");
    }

    function updateDetailElement(element, data) {
        if (data) {
            element.querySelector('span').innerText = data;
            element.classList.remove('hidden');
        } else {
            element.classList.add('hidden');
        }
    }

    function showError(msg) {
        errorText.innerText = msg;
        errorMessage.classList.remove('hidden');
    }
});
