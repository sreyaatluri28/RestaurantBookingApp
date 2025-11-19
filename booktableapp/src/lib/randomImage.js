const IMAGE_NAMES = [
    "PIC 1.jpeg",
    "PIC 2.jpeg",
    "PIC 3.jpeg",
    "PIC 4.jpeg",
    "PIC 5.jpeg",
    "PIC 6.jpeg",
    "PIC 7.jpeg",
    "PIC 8.jpeg",
    "PIC 9.jpeg",
    "PIC 10.jpeg",
    "PIC 11.jpeg",
    "PIC 12.jpeg",
    "PIC 13.jpeg",
    "PIC 14.jpeg",
    "PIC 15.jpeg",
  ];
  
  export function getRandomImagesForId(id, count = 3) {
    const seed = typeof id === 'number'
      ? id
      : id.toString().split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
    const images = new Set();
    let i = 0;
    while (images.size < count && i < IMAGE_NAMES.length * 2) {
      const index = (seed + i * 7) % IMAGE_NAMES.length;
      images.add(`/images/${IMAGE_NAMES[index]}`);
      i++;
    }
    return Array.from(images);
  }
  