// PostCSS ini masih terpakai, ketika dihapus akan menyebabkan ketidakstabilan pada stylingnya
// Alias tailwind css nya gak bisa kepakai dan menyebabkan styling nya berantakan
// Tailwind v4: plugin dipindahkan ke @tailwindcss/postcss (bukan lagi `tailwindcss` langsung)

export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
