// Everything personal on the site lives here. Edit, push, done.

export const profile = {
  name: "Roberto Herrera",
  handle: "betucciny",
  host: "arch",
  tagline: "Software Engineer. Arch user. Videogame and anime enjoyer.",
  hobbies: ["Videogames", "Anime"],
  // Split so the address never appears whole in the page source.
  emailParts: ["betohr48", "gmail.com"],
};

export const links = [
  { label: "github", url: "https://github.com/Betucciny", text: "github.com/Betucciny" },
  {
    label: "linkedin",
    url: "https://www.linkedin.com/in/roberto-a-herrera-1bb656232/",
    text: "linkedin.com/in/roberto-a-herrera",
  },
];

export const email = (): string => profile.emailParts.join("@");
