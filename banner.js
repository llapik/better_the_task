const MurBanner = (() => {
  function uploaded(value) {
    return typeof value === "string" && value.length <= 260000 &&
      /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value);
  }

  function valid(value) {
    return ["cat", "tokyo", "theme"].includes(value) || uploaded(value);
  }

  function paint(element, value, wallpaper = false) {
    const property = wallpaper ? "--mur-wallpaper-image" : "--mur-banner-image";
    element.toggleAttribute(wallpaper ? "data-mur-wallpaper" : "data-mur-photo", valid(value) && value !== "theme");
    if (value === "tokyo") element.style.setProperty(property, "var(--mur-phonk-art)");
    else if (value === "cat" || uploaded(value)) {
      const image = value === "cat" ? MUR_CAT_IMAGE : value;
      element.style.setProperty(property, 'url("' + image + '")');
    } else element.style.removeProperty(property);
  }

  async function read(file) {
    if (!file || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      throw Error("Выбери файл JPG, PNG или WebP.");
    }
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1440 / bitmap.width, 960 / bitmap.height);
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.65, 0.45, 0.28]) {
        const image = canvas.toDataURL("image/webp", quality);
        if (uploaded(image)) return image;
      }
      throw Error("Картинка слишком большая. Выбери файл поменьше.");
    } finally { bitmap.close(); }
  }

  return { valid, uploaded, paint, read };
})();
