import 'react-vertical-timeline-component/style.min.css';

import { fetchImages } from '@/actions/prisma-image-handler';
import { LoadMoreImageTimeline } from '@/components/load-more-image-timeline';
import { fetchUserDataFromSession } from '@/utils/helper';
import { getAllUserFuelsIds } from '@/actions/prisma-user-handler';

const ImageTimeline = async () => {
    const images = await fetchImages(0, 12);
    const user = await fetchUserDataFromSession();
    const allfuelsId = await getAllUserFuelsIds();

    const showName = allfuelsId.includes(user.fuelsId) ? true : false;

    return <LoadMoreImageTimeline images={images} user={user} showName={showName} />;
};

export default ImageTimeline;
