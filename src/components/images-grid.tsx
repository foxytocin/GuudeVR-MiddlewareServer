import Link from 'next/link';

export function ImageGrid({ images }: any) {
    return (
        <>
            {images
                ? images.map((item: any) => (
                      <div key={item.token} className="h-auto max-w-full">
                          <Link href={`/image-details/${item.token}`}>
                              <img className="rounded-lg" src={`data:image/png;base64, ${item.imageBase64}`} alt={item.prompt} loading="lazy" />
                          </Link>
                      </div>
                  ))
                : ''}
        </>
    );
}
