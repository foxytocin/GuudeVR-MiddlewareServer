import { fetchImages } from '@/actions/prisma-image-handler';
import SlideShowPage from './slideshow';

const ImageGallery = async () => {
    try {
        const images = await fetchImages(0, 24);

        return <SlideShowPage imageList={images} />;
    } catch (error) {}
};

export default ImageGallery;
