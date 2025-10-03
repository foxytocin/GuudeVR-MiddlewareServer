import { fetchImages } from '@/actions/prisma-image-handler';
import { LoadMoreImageGrid } from '@/components/load-more-image-grid';

const ImageGallery = async () => {
    try {
        const images = await fetchImages(0, 100);

        return (
            <div className="container mx-auto mb-20">
                <h1 className="mb-6">Image List</h1>
                <LoadMoreImageGrid imageList={images} />
            </div>
        );
    } catch (error) {}
};

export default ImageGallery;
