"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@landing/controller/lib/utils";

export function HoverBorderGradient({
    children,
    containerClassName,
    className,
    as: Tag = "button",
    duration = 1,
    clockwise = true,
    ...props
}: React.PropsWithChildren<
    {
        as?: React.ElementType;
        containerClassName?: string;
        className?: string;
        duration?: number;
        clockwise?: boolean;
    } & React.HTMLAttributes<HTMLElement>
>) {
    const [hovered, setHovered] = useState<boolean>(false);
    const [direction, setDirection] = useState<string>("TOP");

    const rotateDirection = (currentDirection: string) => {
        const directions = ["TOP", "RIGHT", "BOTTOM", "LEFT"];
        const currentIndex = directions.indexOf(currentDirection);
        const nextIndex = clockwise
            ? (currentIndex + 1) % directions.length
            : (currentIndex - 1 + directions.length) % directions.length;
        return directions[nextIndex];
    };

    const mapDirectionToGradient = (dir: string) => {
        const map: Record<string, string> = {
            TOP: "radial-gradient(20.7% 50% at 50% 0%, hsl(var(--primary)) 0%, transparent 100%)",
            LEFT: "radial-gradient(16.6% 43.1% at 0% 50%, hsl(var(--primary)) 0%, transparent 100%)",
            BOTTOM:
                "radial-gradient(20.7% 50% at 50% 100%, hsl(var(--primary)) 0%, transparent 100%)",
            RIGHT:
                "radial-gradient(16.2% 41.19% at 100% 50%, hsl(var(--primary)) 0%, transparent 100%)",
        };
        return map[dir];
    };

    const highlight =
        "radial-gradient(75% 181.15942028985506% at 50% 50%, hsl(var(--primary)) 0%, transparent 100%)";

    useEffect(() => {
        if (!hovered) {
            const interval = setInterval(() => {
                setDirection((prevState) => rotateDirection(prevState));
            }, duration * 1000);
            return () => clearInterval(interval);
        }
    }, [hovered]);

    return (
        <Tag
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className={cn(
                "relative flex content-center bg-black/20 hover:bg-black/10 transition duration-500 dark:bg-white/20 items-center flex-col flex-nowrap gap-10 h-min justify-center overflow-visible p-px decoration-clone w-fit",
                containerClassName
            )}
            {...props}
        >
            <div
                className={cn(
                    "w-auto text-white z-10 bg-black px-4 py-2 rounded-[inherit]",
                    className
                )}
            >
                {children}
            </div>
            <motion.div
                className={cn(
                    "flex-none inset-0 overflow-hidden absolute z-0 rounded-[inherit]"
                )}
                style={{
                    filter: "blur(2px)",
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                }}
                initial={{ background: mapDirectionToGradient(direction) }}
                animate={{
                    background: hovered
                        ? [mapDirectionToGradient(direction), highlight]
                        : mapDirectionToGradient(direction),
                }}
                transition={{ ease: "linear", duration: duration ?? 1 }}
            />
            <div className="bg-black absolute inset-[2px] z-1 flex-none rounded-[inherit]" />
        </Tag>
    );
}
